<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;

class PromoCode extends Model
{
    public const PERCENT = 'percent';
    public const FIXED = 'fixed';

    protected $fillable = [
        'code',
        'batch',
        'note',
        'type',
        'value',
        'max_discount',
        'min_total',
        'usage_limit',
        'usage_limit_per_user',
        'starts_at',
        'ends_at',
        'active',
    ];

    protected $casts = [
        'value' => 'float',
        'max_discount' => 'float',
        'min_total' => 'float',
        'usage_limit' => 'integer',
        'usage_limit_per_user' => 'integer',
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'active' => 'boolean',
    ];

    public static function normalize(?string $code): string
    {
        return strtoupper(trim((string) $code));
    }

    /**
     * Codes that match the filters of the admin list
     */
    public function scopeFilter($query, ?string $search, ?string $batch)
    {
        return $query
            ->when($batch, fn ($query) => $query->where('batch', $batch))
            ->when($search, function ($query) use ($search) {
                // "_" is an ordinary character of a code
                $search = addcslashes($search, '%_\\');
                $query->where(function ($query) use ($search) {
                    $query->where('code', 'like', "%{$search}%")
                        ->orWhere('batch', 'like', "%{$search}%")
                        ->orWhere('note', 'like', "%{$search}%");
                });
            });
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    /**
     * Orders the code is used in: a cancelled one gives the use back
     */
    public function uses()
    {
        return $this->orders()->where('status', '!=', 'cancelled');
    }

    public function discountFor(float $subtotal): float
    {
        $discount = $this->type === self::PERCENT ? $subtotal * $this->value / 100 : $this->value;

        if ($this->type === self::PERCENT && $this->max_discount) {
            $discount = min($discount, $this->max_discount);
        }

        return round(min($discount, $subtotal), 2);
    }
}
