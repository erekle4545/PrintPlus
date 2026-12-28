'use client';

import { Suspense } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import AuthCallbackContent from './AuthCallbackContent';

export default function AuthCallbackPage() {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <AuthCallbackContent />
        </Suspense>
    );
}

function LoadingFallback() {
    const { t } = useLanguage();

    return (
        <div className="container d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
            <div className="text-center">
                <div className="spinner-border text-primary mb-3" role="status">
                    <span className="visually-hidden">{t('loading')}</span>
                </div>
                <p className="text_font">{t('run_social_auth')}</p>
            </div>
        </div>
    );
}