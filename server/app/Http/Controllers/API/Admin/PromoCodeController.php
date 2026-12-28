<?php

namespace App\Http\Controllers\API\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\GeneratePromoCodes;
use App\Http\Requests\StorePromoCode;
use App\Models\Core\PromoCode;
use App\Services\PromoCodeService;
use App\Traits\StreamsRows;
use Illuminate\Http\Request;

class PromoCodeController extends Controller
{
    use StreamsRows;

    public function index(Request $request)
    {
        return PromoCode::query()
            ->withCount('uses')
            ->withSum('uses', 'discount')
            ->filter($request->input('search'), $request->input('batch'))
            ->latest('id')
            ->paginate($request->input('per_page', 20));
    }

    /**
     * All the codes of the current filter, for the Excel file
     */
    public function export(Request $request)
    {
        return $this->streamRows(
            PromoCode::query()
                ->withCount('uses')
                ->filter($request->input('search'), $request->input('batch'))
                ->orderBy('id')
        );
    }

    /**
     * Names of the lists, the newest first
     */
    public function batches()
    {
        return response()->json(
            PromoCode::whereNotNull('batch')
                ->selectRaw('batch, COUNT(*) as codes_count')
                ->groupBy('batch')
                ->orderByRaw('MAX(id) DESC')
                ->get()
        );
    }

    /**
     * Makes a list of different codes with the same terms
     */
    public function generate(GeneratePromoCodes $request, PromoCodeService $promoCodes)
    {
        $promoCodes->generate($request->data(), $request->input('count'), $request->input('prefix', '') ?? '');

        return response()->json(['success' => true], 201);
    }

    public function destroyBatch(Request $request)
    {
        $request->validate(['batch' => 'required|string']);

        return response()->json(['deleted' => PromoCode::where('batch', $request->batch)->delete()]);
    }

    public function store(StorePromoCode $request)
    {
        return response()->json(PromoCode::create($request->data()), 201);
    }

    public function update(StorePromoCode $request, PromoCode $promoCode)
    {
        $promoCode->update($request->data());

        return response()->json($promoCode);
    }

    public function destroy(PromoCode $promoCode)
    {
        $promoCode->delete();

        return response()->json(['success' => true]);
    }
}
