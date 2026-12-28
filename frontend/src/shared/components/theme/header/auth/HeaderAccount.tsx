'use client';

import { useState } from 'react';
import UserIcon from '@/shared/assets/icons/menu/userIcon.svg';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLocalizedRouter } from '@/shared/hooks/useLocalizedRouter';
import { AUTH_SUCCESS_ROUTES } from '@/shared/utils/mix';
import AuthModal, { preloadAuthModal } from '@/shared/components/theme/modal/auth/AuthModal';
import HoverPanel from '../HoverPanel';
import DropdownUserMenu from './DropdownUserMenu';

interface HeaderAccountProps {
    /** The login popup is being opened */
    onLoginOpen?: () => void;
}

/** The account icon: the user's menu, or the login popup for a guest */
export default function HeaderAccount({ onLoginOpen }: HeaderAccountProps) {
    const { user } = useAuth();
    const { t } = useLanguage();
    const router = useLocalizedRouter();
    const [loginOpen, setLoginOpen] = useState(false);

    return (
        <>
            {user ? (
                <HoverPanel
                    label={t('auth.account')}
                    icon={<UserIcon className="top-menu-icon active" />}
                    panelClassName="auth-card-panel"
                >
                    <DropdownUserMenu />
                </HoverPanel>
            ) : (
                <div className="cart-hover-wrapper">
                    <button
                        type="button"
                        className="border-0 bg-transparent"
                        aria-label={t('login')}
                        aria-haspopup="dialog"
                        onPointerEnter={preloadAuthModal}
                        onFocus={preloadAuthModal}
                        onClick={() => {
                            setLoginOpen(true);
                            onLoginOpen?.();
                        }}
                    >
                        <UserIcon className="top-menu-icon" />
                    </button>
                </div>
            )}

            <AuthModal
                show={loginOpen}
                onHide={() => setLoginOpen(false)}
                onSuccess={() => router.push(AUTH_SUCCESS_ROUTES.user)}
            />
        </>
    );
}
