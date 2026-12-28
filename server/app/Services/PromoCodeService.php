<?php

namespace App\Services;

use App\Exceptions\PromoCodeException;
use App\Models\Core\PromoCode;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;

class PromoCodeService
{
    // Without the letters and digits that look the same on paper: 0 and O, 1, I and L
    private const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    private const LENGTH = 8;
    private const CHUNK = 1000;
    // Wrong codes a customer can try in a minute, so that nobody can guess them
    private const WRONG_CODES = 20;

    /**
     * The promo code, if the customer can use it for an order of this amount
     *
     * @param bool $lock - inside the transaction that creates the order: the next customer waits,
     *                     so a code cannot be used more times than allowed
     * @throws PromoCodeException
     */
    public function find(string $code, int $userId, float $subtotal, bool $lock = false): PromoCode
    {
        $wrongCodes = "promo-wrong-codes:{$userId}";
        if (RateLimiter::tooManyAttempts($wrongCodes, self::WRONG_CODES)) {
            throw new PromoCodeException('too_many');
        }

        $promo = PromoCode::where('code', PromoCode::normalize($code))
            ->when($lock, fn ($query) => $query->lockForUpdate())
            ->first();

        if (!$promo || !$promo->active) {
            RateLimiter::hit($wrongCodes);
            throw new PromoCodeException('not_found');
        }
        if ($promo->starts_at && $promo->starts_at->isFuture()) {
            throw new PromoCodeException('not_started');
        }
        if ($promo->ends_at && $promo->ends_at->isPast()) {
            throw new PromoCodeException('expired');
        }
        if ($promo->usage_limit_per_user && $promo->uses()->where('user_id', $userId)->count() >= $promo->usage_limit_per_user) {
            throw new PromoCodeException('already_used');
        }
        if ($promo->usage_limit && $promo->uses()->count() >= $promo->usage_limit) {
            throw new PromoCodeException('used_up');
        }
        if ($promo->min_total && $subtotal < $promo->min_total) {
            throw new PromoCodeException('min_total', ['min_total' => $promo->min_total]);
        }

        return $promo;
    }

    /**
     * Makes as many different random codes as asked, all with the same terms
     */
    public function generate(array $terms, int $count, string $prefix = ''): void
    {
        DB::transaction(function () use ($terms, $count, $prefix) {
            for ($left = $count; $left > 0; $left -= count($codes)) {
                $codes = $this->newCodes(min($left, self::CHUNK), $prefix);

                PromoCode::insert(array_map(fn ($code) => $terms + [
                    'code' => $code,
                    'created_at' => now(),
                    'updated_at' => now(),
                ], $codes));
            }
        });
    }

    /**
     * Random codes nobody has yet; can be fewer than asked when some of them are taken
     */
    private function newCodes(int $count, string $prefix): array
    {
        $codes = [];
        while (count($codes) < $count) {
            $code = $prefix;
            for ($i = 0; $i < self::LENGTH; $i++) {
                $code .= self::LETTERS[random_int(0, strlen(self::LETTERS) - 1)];
            }
            $codes[$code] = $code;
        }

        return array_values(array_diff($codes, PromoCode::whereIn('code', $codes)->pluck('code')->all()));
    }
}
