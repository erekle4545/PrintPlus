'use client';

import { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useLocalizedRouter } from '@/shared/hooks/useLocalizedRouter';
import { AuthMode, useAuthForm } from '@/shared/hooks/useAuthForm';
import { AUTH_SUCCESS_ROUTES } from '@/shared/utils/mix';
import AuthField from '@/shared/components/auth/AuthField';
import SocialButtons from '@/shared/components/auth/SocialButtons';
import Button from '@/shared/components/ui/button/Button';
import TealCheckbox from '@/shared/components/ui/tealCheckbox/tealCheckbox';
import UserIcon from '@/shared/assets/icons/menu/user.svg';

const TABS: { mode: AuthMode; label: string }[] = [
    { mode: 'login', label: 'auth.tab.login' },
    { mode: 'register', label: 'register' },
];

/** Login and registration in the panel under the account icon */
export default function DropdownAuth() {
    const { t } = useLanguage();
    const router = useLocalizedRouter();
    const [mode, setMode] = useState<AuthMode>('login');
    const { values, setValue, errors, clearErrors, sending, submit } = useAuthForm(
        mode,
        () => router.push(AUTH_SUCCESS_ROUTES.user)
    );
    const isRegister = mode === 'register';

    return (
        <div className="auth-card position-relative text_font">
            {/* Triangle pointer */}
            <div className="header-panel-arrow position-absolute top-0 start-50 translate-middle" style={{ marginTop: '-20px' }}>
                <div
                    style={{
                        width: 0,
                        height: 0,
                        borderLeft: '10px solid transparent',
                        borderRight: '10px solid transparent',
                        borderBottom: '10px solid white',
                    }}
                />
            </div>

            <div className="auth-title text-center title_font_bold mb-3">{t('auth.title')}</div>

            <div className="auth-tabs w-100 d-flex justify-content-between gap-2 mb-3" role="tablist">
                {TABS.map((tab) => (
                    <button
                        key={tab.mode}
                        type="button"
                        role="tab"
                        className={`auth-tab text_font btn btn-sm ${mode === tab.mode ? 'btn-auth' : 'btn-outline-auth'}`}
                        aria-selected={mode === tab.mode}
                        onClick={() => {
                            setMode(tab.mode);
                            clearErrors();
                        }}
                    >
                        {t(tab.label)}
                    </button>
                ))}
            </div>

            {errors.general && (
                <div className="alert alert-danger py-1 px-2 mb-2 small" role="alert">{errors.general}</div>
            )}

            <form key={mode} className="auth-form" autoComplete="on" noValidate onSubmit={submit}>
                {isRegister && (
                    <>
                        <AuthField
                            type="text"
                            name="name"
                            autoComplete="name"
                            icon="bi-person"
                            placeholder={t('auth.full.name')}
                            value={values.name}
                            onChange={(e) => setValue('name', e.target.value)}
                            error={errors.name}
                        />
                        <AuthField
                            type="tel"
                            name="phone"
                            autoComplete="tel"
                            inputMode="tel"
                            icon="bi-phone"
                            placeholder={t('checkout.form.phone.label')}
                            value={values.phone}
                            onChange={(e) => setValue('phone', e.target.value)}
                            error={errors.phone}
                        />
                    </>
                )}

                <AuthField
                    type="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    icon="bi-envelope"
                    placeholder={t('email')}
                    value={values.email}
                    onChange={(e) => setValue('email', e.target.value)}
                    error={errors.email}
                />
                <AuthField
                    type="password"
                    name="password"
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    placeholder={t('password')}
                    value={values.password}
                    onChange={(e) => setValue('password', e.target.value)}
                    error={errors.password}
                    hint={isRegister ? t('auth.password.rule') : undefined}
                />

                {isRegister && (
                    <>
                        <AuthField
                            type="password"
                            name="password_confirmation"
                            autoComplete="new-password"
                            placeholder={t('repeat.password')}
                            value={values.password_confirmation}
                            onChange={(e) => setValue('password_confirmation', e.target.value)}
                            error={errors.password_confirmation}
                        />
                        <div className="p-1 mt-3 small">
                            <TealCheckbox
                                label={t('auth.terms.agree')}
                                checked={values.terms}
                                className="p-0"
                                onChange={(e) => setValue('terms', e.target.checked)}
                            />
                            {errors.terms && <div className="text-danger" role="alert">{errors.terms}</div>}
                        </div>
                    </>
                )}

                <Button
                    type="submit"
                    className="mt-3 text-center title_font fw-bolder d-flex justify-content-center"
                    variant="my-btn-blue"
                    startIcon={<UserIcon />}
                    style={{ width: '100%' }}
                    disabled={sending}
                >
                    {t(isRegister ? 'auth.create.account' : 'login')}
                </Button>

                <div className="auth-or my-2">{t('or')}</div>
                <SocialButtons />
            </form>
        </div>
    );
}
