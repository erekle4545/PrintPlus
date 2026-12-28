'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import { useLanguage } from '@/context/LanguageContext';
import { openPaymentPage } from '@/shared/utils/payment';
import Button from '@/shared/components/ui/button/Button';

interface PayOrderButtonProps {
    orderId: number;
    /** An earlier attempt has failed */
    retry?: boolean;
}

/** Opens the payment page of the bank for an order that is not paid yet */
export default function PayOrderButton({ orderId, retry = false }: PayOrderButtonProps) {
    const { t, currentLanguage } = useLanguage();
    const [opening, setOpening] = useState(false);

    const handleClick = async () => {
        setOpening(true);
        if (!await openPaymentPage(orderId, currentLanguage?.code)) {
            toast.warning(t('order.payment.open.failed'));
            setOpening(false);
        }
    };

    return (
        <Button type="button" variant="my-btn-blue" className="title_font" onClick={handleClick} disabled={opening}>
            {t(opening ? 'checkout.button.redirecting' : retry ? 'order.payment.retry' : 'order.payment.pay')}
        </Button>
    );
}
