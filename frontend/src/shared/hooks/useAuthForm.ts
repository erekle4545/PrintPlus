import { FormEvent, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/shared/hooks/useCart';
import type { AuthErrors } from '@/types/auth/auth';

export type AuthMode = 'login' | 'register';

const EMPTY = { name: '', email: '', phone: '', password: '', password_confirmation: '', terms: true };
type Values = typeof EMPTY;

/** The same rule as on the server (Password::min(8)->mixedCase()->numbers()->symbols()) */
const isStrongPassword = (password: string) =>
    [...password].length >= 8 && [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[\p{Z}\p{S}\p{P}]/u].every((rule) => rule.test(password));

/** The fields, their checks and the request of the login and registration forms (the pages and the popup) */
export function useAuthForm(mode: AuthMode, onSuccess: () => void) {
    const { login, register } = useAuth();
    const { mergeGuestCart } = useCart();
    const { t } = useLanguage();
    const [values, setValues] = useState<Values>(EMPTY);
    const [errors, setErrors] = useState<AuthErrors>({});
    const [sending, setSending] = useState(false);

    const setValue = <K extends keyof Values>(field: K, value: Values[K]) => {
        setValues((prev) => ({ ...prev, [field]: value }));
        setErrors(({ [field]: _fixed, general: _general, ...rest }) => rest);
    };

    const validate = (): AuthErrors => {
        const result: AuthErrors = {};
        const email = values.email.trim();

        if (!email) result.email = t('auth.email.required');
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) result.email = t('auth.email.invalid');
        if (!values.password) result.password = t('auth.password.required');
        if (mode === 'login') return result;

        const phone = values.phone.trim();

        if (!values.name.trim()) result.name = t('auth.name.required');
        else if (values.name.trim().length > 255) result.name = t('auth.name.long');
        if (!phone) result.phone = t('auth.phone.required');
        else if (!/^\+?[\d\s()-]{6,20}$/.test(phone)) result.phone = t('auth.phone.invalid');
        if (values.password && !isStrongPassword(values.password)) result.password = t('auth.password.rule');
        if (!values.password_confirmation) result.password_confirmation = t('auth.password.repeat.required');
        else if (values.password_confirmation !== values.password) {
            result.password_confirmation = t('auth.password.mismatch');
        }
        if (!values.terms) result.terms = t('auth.terms.required');
        return result;
    };

    const submit = async (event?: FormEvent) => {
        event?.preventDefault();
        if (sending) return;

        const found = validate();
        setErrors(found);
        if (Object.keys(found).length) return;

        setSending(true);
        const email = values.email.trim();
        const result = mode === 'login'
            ? await login(email, values.password)
            : await register(
                values.name.trim(), email, values.phone.trim(), values.password, values.password_confirmation
            );

        if (result.success) {
            await mergeGuestCart();
            onSuccess();
        } else {
            setErrors(result.errors ?? {});
        }
        setSending(false);
    };

    return { values, setValue, errors, clearErrors: () => setErrors({}), sending, submit };
}
