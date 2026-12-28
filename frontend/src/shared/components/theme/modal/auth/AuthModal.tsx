'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { AuthDialogProps } from './AuthDialog';

const AuthDialog = dynamic(() => import('./AuthDialog'), { ssr: false });

/** Login and registration popup. Its code is loaded only when it is opened for the first time */
export default function AuthModal(props: AuthDialogProps) {
    const [opened, setOpened] = useState(false);

    useEffect(() => {
        if (props.show) setOpened(true);
    }, [props.show]);

    return opened ? <AuthDialog {...props} /> : null;
}
