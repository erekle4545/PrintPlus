import { useState, useCallback } from 'react';
import { changePassword, ChangePasswordData } from '@/shared/api/profile';
import { getServerErrorKey } from "@/shared/utils/serverMessage";

export function useChangePassword() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const updatePassword = useCallback(async (data: ChangePasswordData) => {
        setLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const user = await changePassword(data);
            setSuccess(true);
            setLoading(false);
            return user;
        } catch (err: any) {
            // Word of the dictionary
            setError(getServerErrorKey(err.response?.data, 'profile.password.error'));
            setLoading(false);
            throw err;
        }
    }, []);

    const resetState = useCallback(() => {
        setError(null);
        setSuccess(false);
    }, []);

    return { loading, error, success, updatePassword, resetState };
}