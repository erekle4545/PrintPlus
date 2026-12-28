'use client';

import { use } from 'react';
import LoginForm from '@/shared/components/auth/LoginForm';

interface LoginPageProps {
    searchParams: Promise<{ colSize?: string; returnUrl?: string }>;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
    const { colSize, returnUrl } = use(searchParams);

    return <LoginForm colSize={colSize || undefined} returnUrl={returnUrl} />;
}
