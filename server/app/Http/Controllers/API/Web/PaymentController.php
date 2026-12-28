<?php

namespace App\Http\Controllers\API\Web;

use App\Http\Controllers\Controller;
use App\Models\Core\Order;
use App\Models\Core\Transactions;

use App\Services\BogPaymentService;
use App\Services\OrderPaymentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    private BogPaymentService $bogPayment;
    private OrderPaymentService $orderPayment;

    public function __construct(BogPaymentService $bogPayment, OrderPaymentService $orderPayment)
    {
        $this->bogPayment = $bogPayment;
        $this->orderPayment = $orderPayment;
    }

    /**
     * Initialize payment process
     * Creates a transaction record and initiates payment with BOG
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function initializePayment(Request $request)
    {
        $request->validate([
            'order_id' => 'required|exists:orders,id',
            'language' => 'nullable|in:ka,en,ru',
        ]);

        $order = Order::findOrFail($request->order_id);

        if (!$this->canAccess($request, $order)) {
            return $this->accessDenied();
        }

        // An earlier attempt can be paid already, although the bank's callback has not arrived yet
        foreach ($order->payments()->pending()->whereNotNull('gateway_transaction_id')->get() as $attempt) {
            $this->orderPayment->sync($attempt);
        }
        $order->refresh();

        if ($order->status === 'cancelled' || !in_array($order->payment_status, ['pending', 'failed'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Order cannot be paid',
            ], 400);
        }

        $language = $request->input('language') ?? 'ka';

        $transaction = Transactions::create([
            'order_id' => $order->id,
            'payment_gateway' => 'bog',
            'type' => 'payment',
            'status' => 'pending',
            'amount' => $order->total,
            'currency' => 'GEL',
            'description' => "Payment for Order #{$order->order_number}",
            'customer_ip' => $request->ip(),
        ]);

        $returnUrl = $this->returnUrl($language);

        $result = $this->bogPayment->initializePayment(
            $order->id,
            (float) $order->total,
            "Order #{$order->order_number} - " . config('app.name'),
            config('services.bog.callback_url'),
            $returnUrl,
            $language,
            ['order' => $order->order_number, 'transaction' => $transaction->transaction_id]
        );

        if (!$result['success']) {
            $transaction->markAsFailed($result['error'], $result);
            $order->updatePaymentSummary();

            Log::error('Payment initialization failed', [
                'transaction_id' => $transaction->transaction_id,
                'order_id' => $order->id,
                'error' => $result['error'],
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Payment initialization failed',
            ], 400);
        }

        $transaction->update([
            'gateway_transaction_id' => $result['payment_id'],
            'status' => 'processing',
            'request_data' => [
                'language' => $language,
                'return_url' => $returnUrl,
            ],
            'response_data' => $result,
        ]);

        // The order can be made with another method and paid by card later
        $order->update(['payment_method' => 'card']);
        $order->updatePaymentSummary();

        return response()->json([
            'success' => true,
            'payment_url' => $result['payment_url'],
            'transaction_id' => $transaction->transaction_id,
            'gateway_transaction_id' => $result['payment_id'],
            'order_id' => $order->id,
        ]);
    }

    /**
     * Callback of the bank: "something has changed in this payment".
     * Anybody can send such a request, so nothing in it is trusted except the payment id;
     * the status itself is asked from the bank.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function callback(Request $request)
    {
        $paymentId = $request->input('body.order_id');

        if (!is_string($paymentId) || $paymentId === '') {
            return response()->json([
                'success' => false,
                'message' => 'Invalid callback structure',
            ], 400);
        }

        $transaction = Transactions::payments()->byGatewayTransactionId($paymentId)->first();

        if (!$transaction) {
            Log::warning('Transaction not found for BOG callback', ['bog_order_id' => $paymentId]);

            return response()->json([
                'success' => false,
                'message' => 'Transaction not found',
            ], 404);
        }

        $result = $this->orderPayment->sync($transaction);

        if (!$result['success']) {
            Log::error('BOG callback received, but the payment status could not be checked', [
                'transaction_id' => $transaction->transaction_id,
                'error' => $result['error'],
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Payment status is not available',
            ], 503);
        }

        return response()->json(['success' => true]);
    }

    /**
     * Check payment status manually
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function checkStatus(Request $request)
    {
        $request->validate([
            'transaction_id' => 'required|exists:transactions,transaction_id',
        ]);

        $transaction = Transactions::byTransactionId($request->transaction_id)->firstOrFail();

        if (!$this->canAccess($request, $transaction->order)) {
            return $this->accessDenied();
        }

        if (!$transaction->gateway_transaction_id) {
            return response()->json([
                'success' => false,
                'message' => 'Payment not initialized with gateway',
            ], 400);
        }

        $result = $this->orderPayment->sync($transaction);

        if (!$result['success']) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to check payment status',
            ], 400);
        }

        $transaction->refresh();
        $order = $transaction->order()->first();

        return response()->json([
            'success' => true,
            'transaction' => [
                'id' => $transaction->transaction_id,
                'status' => $transaction->status,
                'amount' => $transaction->amount,
                'completed_at' => $transaction->completed_at,
            ],
            'order' => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'payment_status' => $order->payment_status,
                'paid_amount' => $order->paid_amount,
            ],
        ]);
    }

    /**
     * Process refund for a transaction
     * Admin only
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function refund(Request $request)
    {
        $request->validate([
            'transaction_id' => 'required|exists:transactions,transaction_id',
            'amount' => 'nullable|numeric|min:0.01',
            'reason' => 'nullable|string|max:500',
        ]);

        // The refund is written down before the bank is asked: a second click finds it and cannot return the money twice
        [$payment, $refund, $error] = DB::transaction(function () use ($request) {
            $payment = Transactions::byTransactionId($request->transaction_id)->payments()->lockForUpdate()->firstOrFail();
            $available = $payment->getAvailableRefundAmount();
            $amount = round((float) ($request->input('amount') ?? $available), 2);

            if ($available <= 0) {
                return [$payment, null, ['message' => 'Transaction cannot be refunded']];
            }

            if ($amount > $available) {
                return [$payment, null, [
                    'message' => 'Refund amount exceeds available amount',
                    'available_amount' => $available,
                ]];
            }

            $refund = Transactions::create([
                'order_id' => $payment->order_id,
                'payment_gateway' => $payment->payment_gateway,
                'parent_transaction_id' => $payment->id,
                'type' => 'refund',
                'status' => 'pending',
                'amount' => $amount,
                'currency' => $payment->currency,
                'description' => $request->input('reason') ?? 'Refund for transaction ' . $payment->transaction_id,
                'customer_ip' => $request->ip(),
            ]);

            return [$payment, $refund, null];
        });

        if ($error) {
            return response()->json(['success' => false] + $error, 400);
        }

        $result = $this->bogPayment->refundPayment($payment->gateway_transaction_id, (float) $refund->amount);

        if (!$result['success']) {
            $refund->markAsFailed($result['error'], $result);

            return response()->json([
                'success' => false,
                'message' => $result['error'],
            ], 400);
        }

        $refund->update([
            'gateway_transaction_id' => $result['refund_id'],
            'status' => 'completed',
            'completed_at' => now(),
            'refunded_at' => now(),
            'response_data' => $result['data'],
        ]);
        $payment->order->updatePaymentSummary();

        Log::info('Refund processed', [
            'refund_transaction_id' => $refund->transaction_id,
            'payment_transaction_id' => $payment->transaction_id,
            'amount' => $refund->amount,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Refund processed successfully',
            'refund_transaction' => [
                'id' => $refund->transaction_id,
                'amount' => $refund->amount,
                'status' => $refund->status,
            ],
        ]);
    }

    /**
     * Get transaction details
     *
     * @param string $transactionId
     * @return \Illuminate\Http\JsonResponse
     */
    public function getTransactionDetails(string $transactionId)
    {
        $transaction = Transactions::with(['order', 'parentTransaction', 'refunds'])
            ->byTransactionId($transactionId)
            ->firstOrFail();

        if (!$this->canAccess(request(), $transaction->order)) {
            return $this->accessDenied();
        }

        return response()->json([
            'success' => true,
            'transaction' => [
                'id' => $transaction->transaction_id,
                'gateway_transaction_id' => $transaction->gateway_transaction_id,
                'type' => $transaction->type,
                'status' => $transaction->status,
                'amount' => $transaction->amount,
                'currency' => $transaction->currency,
                'description' => $transaction->description,
                'payment_gateway' => $transaction->payment_gateway,
                'initiated_at' => $transaction->initiated_at,
                'completed_at' => $transaction->completed_at,
                'failed_at' => $transaction->failed_at,
                'refunded_at' => $transaction->refunded_at,
                'error_message' => $transaction->error_message,
                'total_refunded' => $transaction->getTotalRefundedAmount(),
                'available_for_refund' => $transaction->getAvailableRefundAmount(),
                'refunds' => $transaction->refunds->map(fn($r) => [
                    'id' => $r->transaction_id,
                    'amount' => $r->amount,
                    'status' => $r->status,
                    'created_at' => $r->created_at,
                ]),
            ],
            'order' => [
                'id' => $transaction->order->id,
                'order_number' => $transaction->order->order_number,
                'total' => $transaction->order->total,
                'payment_status' => $transaction->order->payment_status,
                'paid_amount' => $transaction->order->paid_amount,
                'refunded_amount' => $transaction->order->refunded_amount,
            ],
        ]);
    }

    /**
     * Get all transactions for an order
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function getOrderTransactions(Request $request)
    {
        $request->validate([
            'order_id' => 'required|exists:orders,id',
        ]);

        $order = Order::with('transactions')->findOrFail($request->order_id);

        if (!$this->canAccess(request(), $order)) {
            return $this->accessDenied();
        }

        return response()->json([
            'success' => true,
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'transactions' => $order->transactions->map(fn($t) => [
                'id' => $t->transaction_id,
                'type' => $t->type,
                'status' => $t->status,
                'amount' => $t->amount,
                'payment_gateway' => $t->payment_gateway,
                'description' => $t->description,
                'created_at' => $t->created_at,
                'completed_at' => $t->completed_at,
            ]),
            'summary' => [
                'total_payments' => $order->completedPayments()->sum('amount'),
                'total_refunds' => $order->refunds()->completed()->sum('amount'),
                'pending_transactions' => $order->pendingTransactions()->count(),
            ],
        ]);
    }

    /**
     * An order belongs to its customer; the admin panel works with all of them
     */
    private function canAccess(Request $request, Order $order): bool
    {
        $user = $request->user();

        return $user && ($order->user_id === $user->id || $user->hasRole('super_admin'));
    }

    private function accessDenied()
    {
        return response()->json([
            'success' => false,
            'message' => 'Unauthorized access',
        ], 403);
    }

    /**
     * The page to which the bank sends the customer back, in the language of the site
     */
    private function returnUrl(string $language): string
    {
        return preg_replace('#/ka/order/payment$#', "/{$language}/order/payment", config('services.bog.return_url'));
    }
}
