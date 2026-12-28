<?php

namespace App\Http\Controllers\API\Web\Order;

use App\Http\Controllers\Controller;
use App\Models\Core\Cart;
use App\Services\PromoCodeService;
use Illuminate\Http\Request;

class PromoCodeController extends Controller
{
    /**
     * What the code takes off the cart of the customer. It is counted again when the order is made
     */
    public function check(Request $request, PromoCodeService $promoCodes)
    {
        $request->validate(['code' => 'required|string|max:50']);

        $userId = $request->user()->id;
        $subtotal = Cart::subtotal(Cart::where('user_id', $userId)->get());
        $promo = $promoCodes->find($request->code, $userId, $subtotal);

        return response()->json([
            'success' => true,
            'data' => [
                'code' => $promo->code,
                'type' => $promo->type,
                'value' => $promo->value,
                'discount' => $promo->discountFor($subtotal),
            ],
        ]);
    }
}
