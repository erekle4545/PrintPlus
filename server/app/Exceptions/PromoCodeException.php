<?php

namespace App\Exceptions;

use Exception;

/**
 * The customer cannot use the promo code. The site shows its own text for every reason
 */
class PromoCodeException extends Exception
{
    private const MESSAGES = [
        'not_found' => 'ასეთი პრომო კოდი არ არსებობს',
        'not_started' => 'პრომო კოდი ჯერ არ მოქმედებს',
        'expired' => 'პრომო კოდს ვადა გაუვიდა',
        'min_total' => 'შეკვეთის თანხა საკმარისი არ არის ამ პრომო კოდისთვის',
        'used_up' => 'პრომო კოდი უკვე გამოყენებულია',
        'too_many' => 'ძალიან ბევრი მცდელობა, სცადეთ ერთ წუთში',
        'already_used' => 'თქვენ უკვე გამოიყენეთ ეს პრომო კოდი',
    ];

    private array $details;

    public function __construct(private string $reason, array $details = [])
    {
        parent::__construct(self::MESSAGES[$reason]);
        $this->details = $details;
    }

    public function report(): bool
    {
        // An ordinary answer to the customer, nothing for the log
        return true;
    }

    public function render()
    {
        return response()->json([
            'success' => false,
            'code' => 'promo_code',
            'reason' => $this->reason,
            'message' => $this->getMessage(),
        ] + $this->details, 422);
    }
}
