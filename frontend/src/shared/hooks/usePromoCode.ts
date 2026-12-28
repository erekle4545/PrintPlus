import { useCallback, useEffect, useRef, useState } from 'react';
import { axiosInstance } from '@/shared/hooks/useHttp';
import { useLanguage } from '@/context/LanguageContext';

interface PromoCode {
    code: string;
    type: 'percent' | 'fixed';
    value: number;
    discount: number;
}

/** Why the server refused the code: { reason, min_total } */
interface PromoCodeError {
    reason?: string;
    min_total?: number;
}

/**
 * Promo code of the checkout. The discount is counted by the server, for the cart it has
 * @param subtotal - price of the cart: the code is checked again when it changes
 */
export function usePromoCode(subtotal: number) {
    const { t } = useLanguage();
    const [promo, setPromo] = useState<PromoCode | null>(null);
    const [error, setError] = useState('');
    const [checking, setChecking] = useState(false);
    const requestId = useRef(0);

    const refuse = useCallback((data?: PromoCodeError) => {
        setPromo(null);
        setError(t(data?.reason ? `checkout.promo.${data.reason}` : 'checkout.promo.error')
            .replace('{amount}', Number(data?.min_total ?? 0).toFixed(2)));
    }, [t]);

    const apply = async (code: string) => {
        const current = ++requestId.current;
        setChecking(true);
        setError('');

        try {
            const response = await axiosInstance.post('/promo-codes/check', { code: code.trim() });
            if (current === requestId.current) setPromo(response.data.data);
        } catch (err: any) {
            if (current === requestId.current) refuse(err.response?.data);
        } finally {
            if (current === requestId.current) setChecking(false);
        }
    };

    const remove = () => {
        requestId.current++;
        setChecking(false);
        setPromo(null);
        setError('');
    };

    useEffect(() => {
        if (promo && subtotal > 0) apply(promo.code);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [subtotal]);

    return { promo, error, checking, apply, remove, refuse };
}
