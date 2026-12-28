'use client';

import { MouseEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';

interface HoverPanelProps {
    label: string;
    icon: ReactNode;
    panelClassName?: string;
    children: ReactNode | ((close: () => void) => ReactNode);
}

// Time to come back when the mouse leaves the panel for a moment
const CLOSE_DELAY = 300;

/**
 * A header icon with a panel under it. A mouse opens it on hover, a finger or the keyboard with a press;
 * it stays open until the mouse goes away (not while a field in it is being filled in), a press outside, Escape or another page.
 */
export default function HoverPanel({ label, icon, panelClassName = '', children }: HoverPanelProps) {
    const { t } = useLanguage();
    const pathname = usePathname();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const [open, setOpen] = useState(false);

    const close = useCallback(() => {
        clearTimeout(timerRef.current);
        timerRef.current = undefined;
        setOpen(false);
    }, []);

    useEffect(() => close(), [pathname, close]);

    useEffect(() => {
        if (!open) return;

        const isInside = (event: Event) => wrapperRef.current?.contains(event.target as Node);
        const closeLater = () => {
            // Somebody is filling in the form: the mouse may be anywhere, e.g. on the browser's list of saved passwords
            if (document.activeElement instanceof HTMLInputElement && wrapperRef.current?.contains(document.activeElement)) return;
            timerRef.current ??= setTimeout(close, CLOSE_DELAY);
        };

        const handleMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            if (isInside(event)) {
                clearTimeout(timerRef.current);
                timerRef.current = undefined;
            } else if (event.movementX || event.movementY) {
                // No movement: the panel became smaller under the mouse, e.g. a product was removed from the cart
                closeLater();
            }
        };
        const handleDown = (event: PointerEvent) => {
            if (!isInside(event)) close();
        };
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close();
        };

        document.addEventListener('pointermove', handleMove);
        document.addEventListener('pointerdown', handleDown);
        document.addEventListener('keydown', handleKey);
        document.documentElement.addEventListener('mouseleave', closeLater);
        return () => {
            clearTimeout(timerRef.current);
            timerRef.current = undefined;
            document.removeEventListener('pointermove', handleMove);
            document.removeEventListener('pointerdown', handleDown);
            document.removeEventListener('keydown', handleKey);
            document.documentElement.removeEventListener('mouseleave', closeLater);
        };
    }, [open, close]);

    // A mouse has opened the panel by hover already, so its click must not close it
    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        const isMouse = (event.nativeEvent as unknown as PointerEvent).pointerType === 'mouse';
        setOpen((value) => isMouse || !value);
    };

    return (
        <div
            ref={wrapperRef}
            className={`cart-hover-wrapper ${open ? 'is-open' : ''}`}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(true)}
        >
            <button
                type="button"
                className="border-0 bg-transparent position-relative"
                aria-label={label}
                aria-expanded={open}
                onClick={handleClick}
            >
                {icon}
            </button>
            <div
                className={`cart-hover-panel ${panelClassName} bg-white shadow p-3 border`}
                onClick={(event) => (event.target as HTMLElement).closest('a') && close()}
            >
                <button
                    type="button"
                    className="cart-hover-panel-close-mob btn-close"
                    aria-label={t('auth.close')}
                    onClick={close}
                />
                {typeof children === 'function' ? children(close) : children}
            </div>
        </div>
    );
}
