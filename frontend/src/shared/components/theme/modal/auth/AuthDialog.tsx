'use client';

import { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, ConfigProvider, Divider, Form, Input, Modal, Segmented } from 'antd';
import { Lock, Mail, Phone, User, UserRound } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { AuthMode, useAuthForm } from '@/shared/hooks/useAuthForm';
import GoogleIcon from '@/shared/assets/icons/auth/google.svg';
import styles from './AuthDialog.module.css';

export interface AuthDialogProps {
    show: boolean;
    onHide: () => void;
    /** Runs after a login or a registration, when the popup is already closed */
    onSuccess?: () => void;
    /** Why the login is needed; without it the usual title is shown */
    title?: string;
    text?: string;
}

const theme = {
    token: {
        colorPrimary: '#52BDBD',
        colorLink: '#2f8f8f',
        colorText: '#2B2A34',
        borderRadius: 12,
        borderRadiusLG: 14,
        controlHeightLG: 46,
        fontFamily: "'FiraGO', sans-serif",
        fontSize: 15,
    },
    components: {
        Modal: { borderRadiusLG: 24 },
        Form: { itemMarginBottom: 14 },
    },
};

export default function AuthDialog({ show, onHide, onSuccess, title, text }: AuthDialogProps) {
    const { t } = useLanguage();
    const { socialLogin } = useAuth();
    const [mode, setMode] = useState<AuthMode>('login');
    const { values, setValue, errors, clearErrors, sending, submit } = useAuthForm(mode, () => {
        onHide();
        onSuccess?.();
    });

    // antd locks the scroll of <body>, but here the page is scrolled by <html>
    useEffect(() => {
        if (!show) return;
        document.documentElement.style.overflowY = 'hidden';
        return () => {
            document.documentElement.style.overflowY = '';
        };
    }, [show]);

    const field = (name: string, hint?: string) => ({
        validateStatus: errors[name] ? 'error' as const : undefined,
        help: errors[name] ?? hint,
    });

    return (
        <ConfigProvider theme={theme}>
            <Modal
                open={show}
                onCancel={onHide}
                footer={null}
                centered
                width={420}
                zIndex={1300}
                destroyOnHidden
                aria-label={title ?? t('auth.title')}
                closable={{ 'aria-label': t('auth.close') }}
                className={styles.dialog}
            >
                <div className={styles.head}>
                    <span className={styles.badge}><UserRound size={26} /></span>
                    <div className={styles.title}>{title ?? t('auth.title')}</div>
                    <div className={styles.text}>{text ?? t('auth.subtitle')}</div>
                </div>

                <Segmented<AuthMode>
                    block
                    size="large"
                    shape="round"
                    className={styles.tabs}
                    value={mode}
                    onChange={(value) => {
                        setMode(value);
                        clearErrors();
                    }}
                    options={[
                        { value: 'login', label: t('auth.tab.login') },
                        { value: 'register', label: t('register') },
                    ]}
                />

                {errors.general && <Alert type="error" showIcon title={errors.general} className={styles.alert} />}

                <Form key={mode} size="large" noValidate onFinish={() => submit()}>
                    {mode === 'register' && (
                        <>
                            <Form.Item {...field('name')}>
                                <Input
                                    name="name"
                                    autoComplete="name"
                                    prefix={<User size={18} />}
                                    placeholder={t('auth.full.name')}
                                    aria-label={t('auth.full.name')}
                                    value={values.name}
                                    onChange={(e) => setValue('name', e.target.value)}
                                />
                            </Form.Item>
                            <Form.Item {...field('phone')}>
                                <Input
                                    name="phone"
                                    type="tel"
                                    inputMode="tel"
                                    autoComplete="tel"
                                    prefix={<Phone size={18} />}
                                    placeholder={t('checkout.form.phone.label')}
                                    aria-label={t('checkout.form.phone.label')}
                                    value={values.phone}
                                    onChange={(e) => setValue('phone', e.target.value)}
                                />
                            </Form.Item>
                        </>
                    )}

                    <Form.Item {...field('email')}>
                        <Input
                            name="email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            prefix={<Mail size={18} />}
                            placeholder={t('email')}
                            aria-label={t('email')}
                            value={values.email}
                            onChange={(e) => setValue('email', e.target.value)}
                        />
                    </Form.Item>
                    <Form.Item {...field('password', mode === 'register' ? t('auth.password.rule') : undefined)}>
                        <Input.Password
                            name="password"
                            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                            prefix={<Lock size={18} />}
                            placeholder={t('password')}
                            aria-label={t('password')}
                            value={values.password}
                            onChange={(e) => setValue('password', e.target.value)}
                        />
                    </Form.Item>

                    {mode === 'register' && (
                        <>
                            <Form.Item {...field('password_confirmation')}>
                                <Input.Password
                                    name="password_confirmation"
                                    autoComplete="new-password"
                                    prefix={<Lock size={18} />}
                                    placeholder={t('repeat.password')}
                                    aria-label={t('repeat.password')}
                                    value={values.password_confirmation}
                                    onChange={(e) => setValue('password_confirmation', e.target.value)}
                                />
                            </Form.Item>
                            <Form.Item {...field('terms')}>
                                <Checkbox
                                    checked={values.terms}
                                    onChange={(e) => setValue('terms', e.target.checked)}
                                >
                                    {t('auth.terms.agree')}
                                </Checkbox>
                            </Form.Item>
                        </>
                    )}

                    <Button type="primary" htmlType="submit" shape="round" block loading={sending} className={styles.submit}>
                        {t(mode === 'login' ? 'login' : 'auth.create.account')}
                    </Button>
                </Form>

                <Divider plain className={styles.or}>{t('or')}</Divider>

                <div className={styles.social}>
                    <Button size="large" shape="round" icon={<GoogleIcon />} onClick={() => socialLogin('google')}>
                        Google
                    </Button>
                    <Button
                        size="large"
                        shape="round"
                        icon={<i className="bi bi-facebook" style={{ color: '#1877F2' }} />}
                        onClick={() => socialLogin('facebook')}
                    >
                        Facebook
                    </Button>
                </div>
            </Modal>
        </ConfigProvider>
    );
}
