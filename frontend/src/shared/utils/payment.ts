import { axiosInstance } from '@/shared/hooks/useHttp';

interface PayableOrder {
    status: string;
    payment_status: string;
    payment_method: string;
}

/** The server accepts a card payment for such an order */
export const isPayableByCard = (order: PayableOrder) =>
    order.payment_method === 'card'
    && order.status !== 'cancelled'
    && ['pending', 'failed'].includes(order.payment_status);

/**
 * Starts a card payment and goes to the page of the bank
 * @returns false when the page could not be opened
 */
export async function openPaymentPage(orderId: number, language = 'ka'): Promise<boolean> {
    try {
        const { data } = await axiosInstance.post('/payments/initialize', { order_id: orderId, language });

        if (!data.success || !data.payment_url) return false;
        window.location.href = data.payment_url;
        return true;
    } catch (error) {
        console.error('Payment initialization error:', error);
        return false;
    }
}
