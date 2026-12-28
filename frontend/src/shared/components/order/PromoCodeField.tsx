'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { usePromoCode } from '@/shared/hooks/usePromoCode';
import styles from './PromoCodeField.module.css';

interface PromoCodeFieldProps {
    promoCode: ReturnType<typeof usePromoCode>;
    disabled?: boolean;
}

export default function PromoCodeField({ promoCode, disabled }: PromoCodeFieldProps) {
    const { t } = useLanguage();
    const [code, setCode] = useState('');
    const { promo, error, checking, apply, remove } = promoCode;

    const submit = () => {
        if (code.trim() && !checking) apply(code);
    };

    if (promo) {
        return (
            <div className={styles.applied}>
                <span className="text_font">
                    {t('checkout.promo.applied')}: <strong>{promo.code}</strong>
                    {promo.type === 'percent' && ` (−${promo.value}%)`}
                </span>
                <button
                    type="button"
                    className={styles.remove}
                    aria-label={t('checkout.promo.remove')}
                    title={t('checkout.promo.remove')}
                    disabled={disabled}
                    onClick={() => {
                        setCode('');
                        remove();
                    }}
                >
                    <X size={18} />
                </button>
            </div>
        );
    }

    return (
        <div>
            <label htmlFor="promo-code" className="fw-bold mb-2 title_font d-block fs-6">{t('checkout.promo.label')}</label>
            <div className={styles.row}>
                <input
                    id="promo-code"
                    className={`${styles.input} text_font`}
                    value={code}
                    placeholder={t('checkout.promo.placeholder')}
                    maxLength={50}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    disabled={disabled}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'promo-code-error' : undefined}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key !== 'Enter') return;
                        // Enter must not send the order
                        e.preventDefault();
                        submit();
                    }}
                />
                <button
                    type="button"
                    className={`${styles.apply} title_font`}
                    disabled={disabled || checking || !code.trim()}
                    onClick={submit}
                >
                    {checking ? <span className="spinner-border spinner-border-sm" /> : t('checkout.promo.apply')}
                </button>
            </div>
            {error && <div id="promo-code-error" role="alert" className="text-danger small text_font mt-1">{error}</div>}
        </div>
    );
}
