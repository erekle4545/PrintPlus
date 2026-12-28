<?php

namespace App\Http\Controllers\API\Web\Order;

use App\Exceptions\PromoCodeException;
use App\Http\Controllers\Controller;
use App\Models\Core\Order;
use App\Models\Core\OrderItem;
use App\Models\Core\Cover;
use App\Models\Core\Cart;
use App\Services\PromoCodeService;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->input('per_page', 15);
        $status = $request->input('status');
        $search = $request->input('search');

        $query = Order::where('user_id', $request->user()->id)->with(['items.product', 'items.covers', 'user'])
            ->orderBy('created_at', 'desc');

        if ($status) {
            $query->where('status', $status);
        }

        if ($search) {
            $query->where(function($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $orders = $query->paginate($perPage);

        // The list does not show it, and it costs three more queries per order
        $orders->getCollection()->makeHidden('payment_details');

        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'required|string|max:50',
            'address' => 'required|string|max:500',
            'city_id' => ['required', 'integer', Rule::in(array_column(config('order.cities'), 'id'))],
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'notes' => 'nullable|string|max:1000',
            'payment_method' => 'required|in:cash,card,bank_transfer',
            'cart_ids' => 'required|array|min:1',
            'cart_ids.*' => 'required|integer',
            'promo_code' => 'nullable|string|max:50',
            'total' => 'required|numeric|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'შეცდომა ვალიდაციაში',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $order = $this->withFreeNumber(fn () => DB::transaction(fn () => $this->createOrder($request), 3));
        } catch (PromoCodeException $e) {
            return $e->render();
        } catch (\Throwable $e) {
            Log::error('Order creation error: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'შეკვეთის შექმნისას დაფიქსირდა შეცდომა',
            ], 500);
        }

        if (!$order) {
            return response()->json([
                'success' => false,
                'code' => 'cart_changed',
                'message' => 'კალათა შეიცვალა, გადაამოწმეთ და სცადეთ თავიდან',
            ], 409);
        }

        return response()->json([
            'success' => true,
            'message' => 'შეკვეთა წარმატებით შეიქმნა',
            'data' => $order->load(['items.covers']),
        ], 201);
    }

    /**
     * Two customers can get the same next number at the same moment; the second one then takes the following number
     */
    private function withFreeNumber(callable $create): ?Order
    {
        return retry(10, $create, 30, fn (\Throwable $e) => $e instanceof QueryException
            && str_contains($e->getMessage(), 'order_number_unique'));
    }

    /**
     * @return Order|null null when the cart is not the one the customer has seen
     * @throws PromoCodeException
     */
    private function createOrder(Request $request): ?Order
    {
        $userId = $request->user()->id;
        $cartIds = array_unique($request->cart_ids);
        // Locked: a second click waits here and then finds an empty cart
        $cartItems = Cart::whereIn('id', $cartIds)->where('user_id', $userId)->lockForUpdate()->get();

        // The price is taken from the cart; the total from the browser only shows what the customer has agreed to
        $subtotal = Cart::subtotal($cartItems);

        if ($cartItems->isEmpty() || $cartItems->count() !== count($cartIds)) {
            return null;
        }

        $promo = $request->promo_code
            ? app(PromoCodeService::class)->find($request->promo_code, $userId, $subtotal, true)
            : null;
        $discount = $promo ? $promo->discountFor($subtotal) : 0;
        $total = round($subtotal - $discount, 2);

        if (abs($total - (float) $request->total) > 0.01) {
            return null;
        }

        $city = collect(config('order.cities'))->firstWhere('id', (int) $request->city_id);

        $order = Order::create([
            'user_id' => $userId,
            'order_number' => $this->generateOrderNumber(),
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'address' => $request->address,
            'city' => $city['name'],
            'city_id' => $request->city_id,
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
            'notes' => $request->notes,
            'payment_method' => $request->payment_method,
            'subtotal' => $subtotal,
            'promo_code_id' => $promo?->id,
            'promo_code' => $promo?->code,
            'discount' => $discount,
            'delivery_cost' => 0,
            'total' => $total,
            'status' => 'pending',
            // The code can take off the whole price: there is nothing to pay
            'payment_status' => $total > 0 ? 'pending' : 'paid',
            'paid_at' => $total > 0 ? null : now(),
        ]);

        foreach ($cartItems as $cartItem) {
            $orderItem = OrderItem::create([
                'order_id' => $order->id,
                'product_id' => $cartItem->product_id,
                'name' => $cartItem->name,
                'price' => $cartItem->price,
                'quantity' => $cartItem->quantity,
                'color' => $cartItem->color,
                'size' => $cartItem->size,
                'extras' => $cartItem->extras,
                'materials' => $cartItem->materials,
                'print_type' => $cartItem->print_type,
                'custom_dimensions' => $cartItem->custom_dimensions,
            ]);

            // The files of the cart item move to the order
            Cover::where('coverable_type', Cart::class)
                ->where('coverable_id', $cartItem->id)
                ->update([
                    'coverable_type' => OrderItem::class,
                    'coverable_id' => $orderItem->id,
                ]);
            $cartItem->delete();
        }

        return $order;
    }

    private function generateOrderNumber(): string
    {
        // Older numbers can have the "ORD-" prefix
        $nextNumber = (int) preg_replace('/\D/', '', (string) Order::latest('id')->value('order_number'));

        do {
            $orderNumber = str_pad(++$nextNumber, 6, '0', STR_PAD_LEFT);
        } while (Order::where('order_number', $orderNumber)->exists());

        return $orderNumber;
    }

    public function show(Request $request, $orderNumber)
    {
        $order = Order::where('order_number', $orderNumber)
            ->where('user_id', $request->user()->id)
            ->with([
                'items.product',
                'items.covers',
                'transactions' => function ($query) {
                    $query->orderBy('created_at', 'desc');
                }])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $order->id,
                'transaction_id' => optional($order->transactions->where('type', 'payment')->first())->transaction_id,
                'order_number' => $order->order_number,
                'status' => $order->status,
                'name' => $order->name,
                'phone' => $order->phone,
                'email' => $order->email,
                'address' => $order->address,
                'city' => $order->city,
                'notes' => $order->notes,
                'total' => (float) $order->total,
                'payment_method' => $order->payment_method,
                'delivery_cost' => $order->delivery_cost,
                'subtotal' => $order->subtotal,
                'promo_code' => $order->promo_code,
                'discount' => (float) $order->discount,
                'payment_status' => $order->payment_status,
                'payment_status_color' => $order->payment_status_color,
                'payment_status_label' => $order->payment_status_label,
                'status_color' => $order->status_color,
                'status_label' => $order->status_label,
                'created_at' => $order->created_at->toISOString(),
                'items' => $order->items->map(function ($item) {
                    return [
                        'id' => $item->id,
                        'color' => $item->color,
                        'size' => $item->size,
                        'materials' => $item->materials,
                        'print_type' => $item->print_type,
                        'name' => $item->name ?? 'N/A',
                        'quantity' => $item->quantity,
                        'price' => (float) $item->price,
                        'product' => $item->product,
                        'covers' => $item->covers,
                        'total' => (float) ($item->price * $item->quantity),
                    ];
                }),
            ],
        ]);
    }

    /**
     * A customer can cancel an order until the work on it begins; a paid one is cancelled by the shop, with a refund
     */
    public function cancel(Request $request, $id)
    {
        $order = Order::where('user_id', $request->user()->id)->findOrFail($id);

        if ($order->status !== 'pending' || $order->paid_amount > 0) {
            return response()->json([
                'success' => false,
                'message' => 'შეკვეთის გაუქმება უკვე შეუძლებელია',
            ], 422);
        }

        $order->update(['status' => 'cancelled']);

        return response()->json([
            'success' => true,
            'message' => 'შეკვეთა გაუქმდა',
            'data' => $order,
        ]);
    }
}
