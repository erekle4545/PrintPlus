'use client';

import { useAuth } from '@/context/AuthContext';
import GoogleIcon from '@/shared/assets/icons/auth/google_page.svg';

/** Login with Google or Facebook */
export default function SocialButtons() {
    const { socialLogin } = useAuth();

    return (
        <div className="d-flex gap-2">
            <button
                type="button"
                onClick={() => socialLogin('google')}
                className="btn btn-outline-primary flex-fill google-button rounded-pill d-flex align-items-center justify-content-center gap-2"
            >
                <GoogleIcon /> Google
            </button>

            <button
                type="button"
                onClick={() => socialLogin('facebook')}
                className="btn btn-primary flex-fill rounded-pill d-flex align-items-center justify-content-center gap-2"
            >
                <span className="bi bi-facebook"></span> Facebook
            </button>
        </div>
    );
}
