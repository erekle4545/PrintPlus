'use client';

import { useLanguage } from '@/context/LanguageContext';

export default function PageSpinner() {
    const { t } = useLanguage();

    return (
        <div className="container py-5">
            <div className="text-center">
                <div className="spinner-border" role="status">
                    <span className="visually-hidden">{t('loading')}</span>
                </div>
            </div>
        </div>
    );
}
