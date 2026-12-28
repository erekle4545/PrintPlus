<?php

namespace App\Services;

use App\Models\Core\Order;
use App\Models\Core\Transactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Keeps transactions and orders in step with the bank.
 * The status is always asked from the bank itself: a callback or a redirect can be sent by anybody.
 */
class OrderPaymentService
{
    private BogPaymentService $bogPayment;

    public function __construct(BogPaymentService $bogPayment)
    {
        $this->bogPayment = $bogPayment;
    }

    /**
     * Ask the bank for the status of a payment and save it
     *
     * @return array ['success' => bool, 'error' => ?string]
     */
    public function sync(Transactions $transaction): array
    {
        $result = $this->bogPayment->checkPaymentStatus($transaction->gateway_transaction_id);

        if (!$result['success']) {
            return $result;
        }

        DB::transaction(function () use ($transaction, $result) {
            // The callback and the return page can arrive at the same moment
            $order = Order::lockForUpdate()->findOrFail($transaction->order_id);
            $transaction->refresh();

            // A finished payment is changed only by a refund
            if ($transaction->isCompleted()) {
                return;
            }

            switch ($result['status']) {
                case 'success':
                    $transaction->markAsCompleted($result['data']);
                    $order->updatePaymentSummary();

                    if ($order->status === 'pending') {
                        $order->update(['status' => 'processing']);
                    }

                    Log::info('Payment completed', [
                        'transaction_id' => $transaction->transaction_id,
                        'order_id' => $order->id,
                    ]);
                    break;

                case 'failed':
                    if (!$transaction->hasFailed()) {
                        $transaction->markAsFailed($this->rejectReason($result['data']), $result['data']);
                        $order->updatePaymentSummary();
                    }
                    break;
            }
        });

        return $result;
    }

    private function rejectReason(array $data): string
    {
        $reason = $data['reject_reason'] ?? 'Payment rejected';
        $code = $data['payment_detail']['code'] ?? null;
        $description = $data['payment_detail']['code_description'] ?? null;

        return $description ? "{$reason} (Code: {$code} - {$description})" : $reason;
    }
}
