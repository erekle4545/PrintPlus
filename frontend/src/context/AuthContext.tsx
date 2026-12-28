'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useLocalizedRouter } from '@/shared/hooks/useLocalizedRouter';
import { axiosInstance, useHttp } from '@/shared/hooks/useHttp';
import { useLanguage } from '@/context/LanguageContext';
import { User, AuthResponse, AuthContextType, AuthResult } from '@/types/auth/auth';
import { toast } from 'react-toastify';
import {clearAuthCookies} from "@/shared/utils/clearAuthCookies";
import {rememberLoginLanguage} from "@/shared/utils/localizePath";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** The server answers in Georgian; here are the same messages in the language of the page */
const SERVER_MESSAGES: Record<string, string> = {
    'მონაცემები არასწორია': 'auth.wrong.credentials',
    'ელ. ფოსტა აუცილებელია': 'auth.email.required',
    'ელ. ფოსტა არასწორია': 'auth.email.invalid',
    'ეს ელ. ფოსტა უკვე დარეგისტრირებულია': 'auth.email.taken',
    'სახელი აუცილებელია': 'auth.name.required',
    'ტელეფონი აუცილებელია': 'auth.phone.required',
    'პაროლი აუცილებელია': 'auth.password.required',
    'პაროლები არ ემთხვევა': 'auth.password.mismatch',
};

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const router = useLocalizedRouter();
    const { t } = useLanguage();

    const userHttp = useHttp<{ user: User }>();
    const logoutHttp = useHttp<{ message: string }>();
    const socialAuthHttp = useHttp<{ url: string }>();
    const refreshHttp = useHttp<{ token: string }>();

    // Check if user is authenticated on mount
    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const response = await userHttp.sendRequest({
                url: '/user',
                method: 'GET',
            });

            if (response && response.user) {
                setUser(response.user);
            } else {
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('token');
                }
                setUser(null);
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            if (typeof window !== 'undefined') {
                localStorage.removeItem('token');
            }
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    // Signs in or registers. The errors of the fields come back to the form that sent them
    const authenticate = async (url: '/login' | '/register', data: Record<string, string>, messages: {
        success: string;
        error: string;
    }): Promise<AuthResult> => {
        try {
            const response = await axiosInstance.post<AuthResponse>(url, data);

            if (response.data?.token) {
                localStorage.setItem('token', response.data.token);
                setUser(response.data.user);
                toast.success(t(messages.success));
                return { success: true };
            }
        } catch (error: any) {
            const fieldErrors = error.response?.data?.errors as Record<string, string[]> | undefined;

            if (fieldErrors) {
                const errors = Object.fromEntries(
                    Object.entries(fieldErrors).map(([field, [message]]) => [
                        field,
                        SERVER_MESSAGES[message] ? t(SERVER_MESSAGES[message]) : message,
                    ])
                );
                return { success: false, errors };
            }
        }

        return { success: false, errors: { general: t(messages.error) } };
    };

    const login = async (email: string, password: string): Promise<AuthResult> => {
        // Clear old session before login
        clearAuthCookies();

        return authenticate('/login', { email, password }, {
            success: 'auth.login.success',
            error: 'auth.login.error',
        });
    };

    const register = async (
        name: string,
        email: string,
        phone: string,
        password: string,
        password_confirmation: string
    ): Promise<AuthResult> => {
        return authenticate('/register', { name, email, phone, password, password_confirmation }, {
            success: 'auth.register.success',
            error: 'auth.register.error',
        });
    };

    const socialLogin = async (provider: 'facebook' | 'google'): Promise<void> => {
        try {
            // Clear only auth-related data, keep cart cookies
            if (typeof window !== 'undefined') {
                localStorage.removeItem('token');
                clearAuthCookies();
                // console.log('Cleared auth data before OAuth');
            }

            const response = await socialAuthHttp.sendRequest({
                url: `/auth/${provider}`,
                method: 'GET',
            });

            if (response && response.url && typeof window !== 'undefined') {
                rememberLoginLanguage();
                window.location.href = response.url;
            } else {
                toast.error(t('auth.social.error'));
            }
        } catch (error) {
            console.error('Social login failed:', error);
            toast.error(t('auth.social.error'));
        }
    };

    const handleSocialCallback = async (token: string): Promise<void> => {
        try {
            // console.log('Handling social callback with token:', token.substring(0, 20) + '...');

            // CRITICAL: Clear old token FIRST
            if (typeof window !== 'undefined') {
                localStorage.removeItem('token');
            }

            // Save NEW token
            if (typeof window !== 'undefined') {
                localStorage.setItem('token', token);
                // console.log('New token saved to localStorage');
            }

            // Fetch user data with NEW token
            const response = await userHttp.sendRequest({
                url: '/user',
                method: 'GET',
            });

            // console.log('User fetched:', response?.user?.email);

            if (response && response.user) {
                setUser(response.user);
                toast.success(t('auth.login.success'));
            }
        } catch (error) {
            console.error('Failed to fetch user after social login:', error);
            if (typeof window !== 'undefined') {
                localStorage.removeItem('token');
            }
            toast.error(t('auth.user.error'));
            throw error;
        }
    };
    const logout = async (): Promise<void> => {
        try {
            await logoutHttp.sendRequest({
                url: '/logout',
                method: 'POST',
            });
            toast.success(t('auth.logout.success'));
        } catch (error) {
            console.error('Logout error:', error);
            toast.error(t('auth.logout.error'));
        } finally {
            if (typeof window !== 'undefined') {
                localStorage.removeItem('token');
            }
            setUser(null);
            router.push('/login');
        }
    };

    const refreshToken = async (): Promise<void> => {
        try {
            const response = await refreshHttp.sendRequest({
                url: '/refresh',
                method: 'POST',
            });

            if (response && response.token && typeof window !== 'undefined') {
                localStorage.setItem('token', response.token);
            }
        } catch (error) {
            console.error('Token refresh failed:', error);
            toast.error(t('auth.session.error'));
            logout();
        }
    };

    const value: AuthContextType = {
        user,
        loading,
        login,
        register,
        socialLogin,
        logout,
        checkAuth,
        refreshToken,
        handleSocialCallback,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};