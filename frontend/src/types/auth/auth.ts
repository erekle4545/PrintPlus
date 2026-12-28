export interface User {
    id: number;
    name: string;
    phone: string;
    email: string;
    email_verified_at?: string;
    created_at?: string;
}

export interface AuthResponse {
    user: User;
    token: string;
    message?: string;
}

export interface AuthError {
    errors?: {
        [key: string]: string[];
    };
    error?: string;
}

/** An error text for each field that has one; "general" belongs to no field */
export type AuthErrors = Record<string, string>;

export interface AuthResult {
    success: boolean;
    errors?: AuthErrors;
}

export interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<AuthResult>;
    register: (name: string, email: string,phone: string, password: string, password_confirmation: string) => Promise<AuthResult>;
    socialLogin: (provider: 'facebook' | 'google') => Promise<void>;
    logout: () => Promise<void>;
    checkAuth: () => Promise<void>;
    refreshToken: () => Promise<void>;
    handleSocialCallback: (token: string) => Promise<void>;

}