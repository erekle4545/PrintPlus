'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLocalizedRouter } from '@/shared/hooks/useLocalizedRouter';
import { useAuthForm } from '@/shared/hooks/useAuthForm';
import { AUTH_SUCCESS_ROUTES } from "@/shared/utils/mix";
import Button from "@/shared/components/ui/button/Button";
import UserIcon from "@/shared/assets/icons/menu/user.svg";
import LocalizedLink from "@/shared/components/LocalizedLink/LocalizedLink";
import AuthField from "@/shared/components/auth/AuthField";
import SocialButtons from "@/shared/components/auth/SocialButtons";
import { useLanguage } from "@/context/LanguageContext";

export default function Page() {
    const { t } = useLanguage();
    const { user, loading } = useAuth();
    const router = useLocalizedRouter();
    const { values, setValue, errors, sending, submit } = useAuthForm(
        'register',
        () => router.push(AUTH_SUCCESS_ROUTES.user)
    );

    // Redirect to dashboard if user is already logged in
    useEffect(() => {
        if (!loading && user) {
            router.push(AUTH_SUCCESS_ROUTES.user);
        }
    }, [user, loading, router]);

    // Show loading while checking auth
    if (loading) {
        return (
            <div className="container text-center mt-5 mb-5">
                <div className="spinner-border text-dark" role="status">
                    <span className="visually-hidden">{t('loading', 'loading')}</span>
                </div>
            </div>
        );
    }

    // Don't show register form if user is already logged in
    if (user) {
        return null;
    }

    return (
        <div className="container">
            <div className="row justify-content-center">
                <div className="col-md-4 col-sm-12 m-5 desktop-only-border rounded-4">
                    <div className="auth-card position-relative text_font">
                        <div className="auth-title text-center title_font_bold mt-4">
                            {t('register', 'register')}
                        </div>

                        {errors.general && (
                            <div className="alert alert-danger text_font" role="alert">
                                {errors.general}
                            </div>
                        )}

                        <form className="auth-form p-xl-4" autoComplete="on" noValidate onSubmit={submit}>
                            <AuthField
                                type="text"
                                name="name"
                                autoComplete="name"
                                icon="bi-person"
                                placeholder={t('name', 'name')}
                                value={values.name}
                                onChange={(e) => setValue('name', e.target.value)}
                                error={errors.name}
                            />
                            <AuthField
                                type="email"
                                name="email"
                                autoComplete="email"
                                inputMode="email"
                                icon="bi-envelope"
                                placeholder={t('email', 'email')}
                                value={values.email}
                                onChange={(e) => setValue('email', e.target.value)}
                                error={errors.email}
                            />
                            <AuthField
                                type="tel"
                                name="phone"
                                autoComplete="tel"
                                inputMode="tel"
                                icon="bi-phone"
                                placeholder={t('phone', 'phone')}
                                value={values.phone}
                                onChange={(e) => setValue('phone', e.target.value)}
                                error={errors.phone}
                            />
                            <AuthField
                                type="password"
                                name="password"
                                autoComplete="new-password"
                                placeholder={t('password', 'password')}
                                value={values.password}
                                onChange={(e) => setValue('password', e.target.value)}
                                error={errors.password}
                                hint={t('auth.password.rule')}
                            />
                            <AuthField
                                type="password"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder={t('repeat.password', 'repeat.password')}
                                value={values.password_confirmation}
                                onChange={(e) => setValue('password_confirmation', e.target.value)}
                                error={errors.password_confirmation}
                            />

                            <Button
                                type="submit"
                                className={'text-center title_font fw-bolder d-flex justify-content-center'}
                                variant={'my-btn-blue'}
                                startIcon={<UserIcon />}
                                style={{ width: '100%' }}
                                disabled={sending}
                            >
                                {t('register', 'register')}
                            </Button>

                            <div className="auth-or my-2">{t('or', 'or')}</div>

                            <SocialButtons />

                            <div className="text-center mt-3">
                                <LocalizedLink className="text_font text-decoration-none" href={'/login'}>
                                    {t('already.have.account.login', 'already.have.account.login')}
                                </LocalizedLink>
                            </div>
                        </form>

                    </div>
                </div>
            </div>
        </div>
    );
}
