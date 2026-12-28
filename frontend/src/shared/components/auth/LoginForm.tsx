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
import {useLanguage} from "@/context/LanguageContext";
import CustomLoader from "@/shared/components/ui/loader/customLoader";
import {Alert} from "@/shared/components/ui/alert/alert";

interface LoginFormProps {
    colSize?: string;
    returnUrl?: string;
}

export default function LoginForm({ colSize = 'col-md-4', returnUrl }: LoginFormProps) {
    const {t} = useLanguage();
    const { user, loading } = useAuth();
    const router = useLocalizedRouter();
    const target = returnUrl || AUTH_SUCCESS_ROUTES.user;
    const { values, setValue, errors, sending, submit } = useAuthForm('login', () => router.push(target));

    // Redirect to dashboard if user is already logged in
    useEffect(() => {
        if (!loading && user) {
            router.push(target);
        }
    }, [user, loading, router, target]);

    // Show loading while checking auth
    if (loading) {
        return (<CustomLoader/>);
    }

    // Don't show login form if user is already logged in
    if (user) {
        return null;
    }

    return (
        <div className="container">
            <div className="row justify-content-center ">
                <div className={`${colSize} col-sm-12 m-5 desktop-only-border rounded-4`}>
                    <div className="auth-card position-relative text_font  ">
                        {errors.general && (
                            <Alert
                                className={"w-auto m-xl-4 m-auto "}
                                message={errors.general}
                                type="error"
                            />
                        )}

                        <div className="auth-title  text-center title_font_bold mt-4">{t('login','login')}</div>

                        <form className="auth-form p-xl-4" autoComplete="on" noValidate onSubmit={submit}>
                            <AuthField
                                type="email"
                                name="email"
                                autoComplete="email"
                                inputMode="email"
                                icon="bi-envelope"
                                placeholder={t('email','email')}
                                value={values.email}
                                onChange={(e) => setValue('email', e.target.value)}
                                error={errors.email}
                            />
                            <AuthField
                                type="password"
                                name="password"
                                autoComplete="current-password"
                                placeholder={t('password','password')}
                                value={values.password}
                                onChange={(e) => setValue('password', e.target.value)}
                                error={errors.password}
                            />

                            <Button
                                type="submit"
                                className={'mt-4 text-center title_font fw-bolder d-flex justify-content-center'}
                                variant={'my-btn-blue'}
                                startIcon={<UserIcon />}
                                style={{ width: '100%' }}
                                disabled={sending}
                            >
                                {t('login','login')}
                            </Button>

                            <div className="auth-or my-2">{t('or','or')}</div>

                            <SocialButtons />

                            <div className="text-center mt-3">
                                <LocalizedLink
                                    className="text_font text-decoration-none"
                                    href={'/register'}>

                                    {t('dont.have.account.register','dont.have.account.register')}
                                </LocalizedLink>

                            </div>
                        </form>

                    </div>
                </div>
            </div>
        </div>
    );
}
