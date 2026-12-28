<?php

namespace App\Services;

use App\Models\Core\Products;
use Illuminate\Support\Collection;

/**
 * The browser sends the price together with the chosen options.
 * This class calculates the lowest price such a choice can have, so an order cannot be made cheaper than the shop sells it.
 */
class ProductPriceService
{
    /**
     * @param Products $product
     * @param array $choice size, color, materials, print_type, extras, custom_dimensions (names, as the cart keeps them)
     * @return float
     */
    public function lowestPrice(Products $product, array $choice): float
    {
        $product->loadMissing(['sizes', 'colors', 'materials', 'printTypes', 'extras']);

        $extras = $this->names($choice['extras'] ?? null);

        // Some pages send the print type only in the list of chosen options, next to the extras
        $printTypes = empty($choice['print_type'])
            ? array_diff($this->names($choice['custom_dimensions'] ?? null), $extras)
            : [$choice['print_type'], ...array_map('trim', explode(',', $choice['print_type']))];

        $price = $product->sale_price > 0 ? $product->sale_price : $product->price;

        return round(
            (float) $price
            + $this->optionsPrice($product->sizes, [$choice['size'] ?? null])
            + $this->optionsPrice($product->colors, [$choice['color'] ?? null])
            + $this->optionsPrice($product->materials, [$choice['materials'] ?? null])
            + $this->optionsPrice($product->printTypes, $printTypes)
            + $this->optionsPrice($product->extras, $extras),
            2
        );
    }

    /**
     * Sum of the chosen options; when several options have the same name, the cheapest one is taken
     */
    private function optionsPrice(Collection $options, array $names): float
    {
        return (float) $options
            ->whereIn('name', array_filter($names))
            ->groupBy('name')
            ->sum(fn (Collection $same) => $same->min(
                fn ($option) => (float) ($option->pivot->price ?? $option->base_price)
            ));
    }

    private function names($value): array
    {
        return is_array($value) ? array_values(array_filter($value, 'is_string')) : [];
    }
}
