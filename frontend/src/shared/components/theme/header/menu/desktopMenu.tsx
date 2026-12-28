// shared/components/theme/header/menu/desktopMenu.tsx
'use client';

import { MenuItem } from '@/types/menu/menu';
import { PointerEvent, useEffect, useRef, useState } from 'react';
import MenuArrow from '@/shared/assets/icons/menu/menuArrow.svg';
import LocalizedLink from '@/shared/components/LocalizedLink/LocalizedLink';
import {getMenuItemSlug} from "@/shared/utils/mix";

interface DesktopMenuProps {
    items: MenuItem[];
}

export default function DesktopMenu({ items }: DesktopMenuProps) {
    const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
    const [activeSubmenu, setActiveSubmenu] = useState<number | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    // On a touch screen nothing "leaves" the menu, so a press outside closes it
    useEffect(() => {
        if (activeDropdown === null) return;

        const handleDown = (event: globalThis.PointerEvent) => {
            if (menuRef.current?.contains(event.target as Node)) return;
            setActiveDropdown(null);
            setActiveSubmenu(null);
        };
        document.addEventListener('pointerdown', handleDown);
        return () => document.removeEventListener('pointerdown', handleDown);
    }, [activeDropdown]);

    // A mouse opens a list by hover, a finger by a press on its title
    const opensList = (id: number, setActive: typeof setActiveDropdown) => ({
        onPointerEnter: (event: PointerEvent) => event.pointerType === 'mouse' && setActive(id),
        onPointerLeave: (event: PointerEvent) => event.pointerType === 'mouse' && setActive(null),
    });
    const togglesList = (id: number, setActive: typeof setActiveDropdown) => ({
        onPointerUp: (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') setActive((current) => (current === id ? null : id));
        },
    });

    const renderMenuItem = (item: MenuItem, depth: number = 0) => {
        if (!item.active) return null;

        const hasChildren = item.children && item.children.length > 0;
        const menuLink = item.info?.link || getMenuItemSlug(item);

        if (depth === 0) {
            // Top level menu items
            if (hasChildren) {
                return (
                    <div
                        key={item.id}
                        className="dropdown"
                        {...opensList(item.id, setActiveDropdown)}
                    >
                        <div className="menu-link d-inline-flex align-items-center gap-1" {...togglesList(item.id, setActiveDropdown)}>
                            {item.info?.title} <MenuArrow />
                        </div>
                        <ul className={`dropdown-menu ${activeDropdown === item.id ? 'show' : ''}`}>
                            {item.children?.map((child) => renderMenuItem(child, depth + 1))}
                        </ul>
                    </div>
                );
            } else {
                return (
                    <LocalizedLink key={item.id} href={menuLink} className="menu-link">
                        {item.info?.title}
                    </LocalizedLink>
                );
            }
        } else if (depth === 1) {
            // First level dropdown items
            if (hasChildren) {
                return (
                    <li
                        key={item.id}
                        className="dropdown-submenu position-relative"
                        {...opensList(item.id, setActiveSubmenu)}
                    >
                        <div className="dropdown-item d-inline-flex align-items-center gap-1" {...togglesList(item.id, setActiveSubmenu)}>
                            {item.info?.title} <MenuArrow />
                        </div>
                        <ul className={`dropdown-menu position-absolute ${activeSubmenu === item.id ? 'show' : ''}`}>
                            {item.children?.map((child) => renderMenuItem(child, depth + 1))}
                        </ul>
                    </li>
                );
            } else {
                return (
                    <li key={item.id}>
                        <LocalizedLink href={menuLink} className="dropdown-item">
                            {item.info?.title}
                        </LocalizedLink>
                    </li>
                );
            }
        } else {
            // Deeper nested items (depth 2+)
            return (
                <li key={item.id}>
                    <LocalizedLink href={menuLink} className="dropdown-item">
                        {item.info?.title}
                    </LocalizedLink>
                </li>
            );
        }
    };

    return (
        <div ref={menuRef} className="main-menu d-none d-xl-flex align-items-center gap-4">
            {items.map((item) => renderMenuItem(item))}
        </div>
    );
}