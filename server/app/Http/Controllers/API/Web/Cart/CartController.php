<?php

namespace App\Http\Controllers\API\Web\Cart;

use App\Http\Controllers\Controller;
use App\Models\Core\Cart;
use App\Models\Core\Cover;
use App\Models\Core\GuestCart;
use App\Models\Core\Files;
use App\Models\Core\Products;
use App\Services\ProductPriceService;
use App\Traits\GuestSessionTrait;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class CartController extends Controller
{
    use GuestSessionTrait;

    /** What makes two cart items the same product */
    private const OPTIONS = ['product_id', 'price', 'color', 'size', 'materials', 'print_type', 'extras', 'custom_dimensions'];

    private function isAuthenticated(): bool
    {
        return auth('sanctum')->check();
    }

    /**
     * Whose cart it is: a user's, or a guest session's
     */
    private function owner(Request $request): array
    {
        return $this->isAuthenticated()
            ? ['user_id' => auth('sanctum')->id()]
            : ['session_id' => $this->getGuestSessionId($request)];
    }

    private function cartOf(array $owner): Builder
    {
        return (isset($owner['user_id']) ? Cart::query() : GuestCart::query())->where($owner);
    }

    private function cart(Request $request): Builder
    {
        return $this->cartOf($this->owner($request));
    }

    public function index(Request $request)
    {
        $cartItems = $this->cart($request)
            ->with(['product' => function ($query) {
                $query->select('id', 'price', 'sale_price');
            }])
            ->get();

        return response()->json([
            'success' => true,
            'data' => $cartItems,
        ]);
    }

    public function store(Request $request, ProductPriceService $prices)
    {
        $validator = Validator::make($request->all(), [
            'product_id' => ['required', Rule::exists('products', 'id')->where('status', config('page.status.active'))],
            'name' => 'nullable|string|max:255',
            'quantity' => 'required|integer|min:1',
            'price' => 'required|numeric|min:0',
            'image' => 'nullable|string',
            'color' => 'nullable|string|max:100',
            'size' => 'nullable|string|max:100',
            'materials' => 'nullable|string|max:1000',
            'print_type' => 'nullable|string|max:1000',
            'extras' => 'nullable|array',
            'custom_dimensions' => 'nullable|array',
            'custom_dimensions.width' => 'nullable|numeric|min:0',
            'custom_dimensions.height' => 'nullable|numeric|min:0',
            'cover_id' => 'nullable|array',
            'cover_id.*' => 'nullable|integer|exists:files,id',
            'cover_type' => 'nullable|array',
            'cover_type.*' => 'string|in:image,video,pdf,file',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'შეცდომა ვალიდაციაში',
                'errors' => $validator->errors(),
            ], 422);
        }

        $product = Products::with('info')->findOrFail($request->product_id);

        $choice = $request->only(['size', 'color', 'materials', 'print_type', 'extras', 'custom_dimensions']);

        $values = [
            'product_id' => $product->id,
            'name' => $request->name ?: ($product->info->name ?? 'პროდუქტი #' . $product->id),
            // The browser cannot lower the price of the shop
            'price' => max(round((float) $request->price, 2), $prices->lowestPrice($product, $choice)),
            'quantity' => (int) $request->quantity,
            'image' => $request->image,
            'color' => $request->color,
            'size' => $request->size,
            'materials' => $request->materials,
            'print_type' => $request->print_type,
            'extras' => $request->extras ? json_encode($request->extras) : null,
            'custom_dimensions' => $request->custom_dimensions ? json_encode($request->custom_dimensions) : null,
        ];
        $files = $this->uploadedFiles($request->uploaded_file);

        [$cartItem, $isNew] = DB::transaction(fn () => $this->addToCart($this->owner($request), $values, $files));

        return response()->json([
            'success' => true,
            'message' => 'პროდუქტი დაემატა კალათაში',
            'data' => $cartItem,
        ], $isNew ? 201 : 200);
    }

    /**
     * The same product with the same options only gets a bigger quantity.
     * Items with uploaded files are never joined: every one is printed from its own files.
     *
     * @param array $owner
     * @param array $values
     * @param array $files [file id => quantity]
     * @return array [cart item, is it new]
     */
    private function addToCart(array $owner, array $values, array $files): array
    {
        if (!$files) {
            $same = $this->cartOf($owner)
                ->where('product_id', $values['product_id'])
                ->get()
                ->first(fn (Model $item) => $this->hasSameOptions($item, $values) && !$this->covers($item)->exists());

            if ($same) {
                $same->increment('quantity', $values['quantity']);

                return [$same, false];
            }
        }

        $item = $this->cartOf($owner)->create($owner + $values);

        foreach ($files as $fileId => $quantity) {
            Cover::create([
                'coverable_id' => $item->id,
                'coverable_type' => get_class($item),
                'files_id' => $fileId,
                'cover_type' => 1,
                'quantity' => $quantity,
            ]);
        }

        return [$item, true];
    }

    private function hasSameOptions(Model $item, array $values): bool
    {
        foreach (self::OPTIONS as $option) {
            if ($option === 'price' ? abs($item->price - $values['price']) >= 0.01 : $item->$option != $values[$option]) {
                return false;
            }
        }

        return true;
    }

    /**
     * @param mixed $value list of {file_id, quantity}, or the same list as JSON
     * @return array [file id => quantity], only files that this customer has uploaded
     */
    private function uploadedFiles($value): array
    {
        $list = is_string($value) ? json_decode($value, true) : $value;
        $files = [];
        $urls = [];

        foreach (is_array($list) ? $list : [] as $file) {
            $id = (int) ($file['file_id'] ?? 0);
            $files[$id] = ($files[$id] ?? 0) + max(1, (int) ($file['quantity'] ?? 1));
            $urls[$id] = (string) ($file['url'] ?? '');
        }

        // The numbers of the files are easy to guess. Whose session has ended after the upload
        // still knows the link of the file, that cannot be guessed
        $own = Files::whereIn('id', array_keys($files))->get()->filter(
            fn (Files $file) => ($this->isAuthenticated() && $file->user_id == auth('sanctum')->id())
                || str_ends_with($urls[$file->id], '/' . $file->output_path)
        );

        return array_intersect_key($files, $own->pluck('id', 'id')->all());
    }

    private function covers(Model $item): Builder
    {
        return Cover::where('coverable_type', get_class($item))->where('coverable_id', $item->id);
    }

    public function update(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'quantity' => 'required|integer|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'შეცდომა ვალიდაციაში',
                'errors' => $validator->errors(),
            ], 422);
        }

        $cartItem = $this->cart($request)->findOrFail($id);
        $cartItem->update(['quantity' => $request->quantity]);

        return response()->json([
            'success' => true,
            'message' => 'რაოდენობა განახლდა',
            'data' => $cartItem,
        ]);
    }

    public function destroy(Request $request, $id)
    {
        $cartItem = $this->cart($request)->findOrFail($id);

        $this->covers($cartItem)->delete();
        $cartItem->delete();

        return response()->json([
            'success' => true,
            'message' => 'პროდუქტი წაიშალა კალათიდან',
        ]);
    }

    public function clear(Request $request)
    {
        $cart = $this->cart($request);

        Cover::where('coverable_type', get_class($cart->getModel()))
            ->whereIn('coverable_id', (clone $cart)->pluck('id'))
            ->delete();
        $cart->delete();

        return response()->json([
            'success' => true,
            'message' => 'კალათა გასუფთავდა',
        ]);
    }

    public function stats(Request $request)
    {
        $cartItems = $this->cart($request)->get();

        $totalItems = $cartItems->sum('quantity');
        $totalPrice = $cartItems->sum(function ($item) {
            return $item->price * $item->quantity;
        });

        return response()->json([
            'success' => true,
            'data' => [
                'total_items' => $totalItems,
                'total_price' => round($totalPrice, 2),
            ],
        ]);
    }

    public function mergeGuestCart(Request $request)
    {
        $guest = ['session_id' => $this->getGuestSessionId($request)];
        $user = ['user_id' => $request->user()->id];

        $merged = DB::transaction(function () use ($guest, $user) {
            // Two tabs can ask for it at the same moment
            $guestItems = $this->cartOf($guest)->lockForUpdate()->get();

            foreach ($guestItems as $guestItem) {
                $files = $this->covers($guestItem)->pluck('quantity', 'files_id')->all();

                $this->addToCart($user, $guestItem->only([...self::OPTIONS, 'name', 'image', 'quantity']), $files);

                $this->covers($guestItem)->delete();
                $guestItem->delete();
            }

            return $guestItems->count();
        });

        if (!$merged) {
            return response()->json([
                'success' => true,
                'message' => 'კალათა ცარიელია',
            ]);
        }

        cookie()->queue(cookie()->forget('cart_session_id'));

        return response()->json([
            'success' => true,
            'message' => 'კალათა წარმატებით განახლდა',
            'merged_items' => $merged,
        ]);
    }
}
