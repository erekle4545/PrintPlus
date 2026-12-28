'use client';

import UserIcon from '@/shared/assets/icons/menu/userIcon.svg';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import HoverPanel from '../HoverPanel';
import DropdownAuth from './DropdownAuth';
import DropdownUserMenu from './DropdownUserMenu';

/** The account icon with a panel under it: the user's menu, or login and registration for a guest */
export default function HeaderAccount() {
    const { user } = useAuth();
    const { t } = useLanguage();

    return (
        <HoverPanel
            label={t(user ? 'auth.account' : 'login')}
            icon={<UserIcon className={`top-menu-icon ${user ? 'active' : ''}`} />}
            panelClassName="auth-card-panel"
        >
            {user ? <DropdownUserMenu /> : <DropdownAuth />}
        </HoverPanel>
    );
}
