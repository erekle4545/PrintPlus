'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { AuthDialogProps } from './AuthDialog';

const loadDialog = () => import('./AuthDialog');
const AuthDialog = dynamic(loadDialog, { ssr: false });

/** Call when the popup is likely to be needed soon, so that it opens without a wait */
export const preloadAuthModal = () => { void loadDialog(); };

/** Login and registration popup. Its code is loaded only when it is opened for the first time */
export default function AuthModal(props: AuthDialogProps) {
    const [opened, setOpened] = useState(false);

    useEffect(() => {
        if (props.show) setOpened(true);
    }, [props.show]);

    return opened ? <AuthDialog {...props} /> : null;
}
