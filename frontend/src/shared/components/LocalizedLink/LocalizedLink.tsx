'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { UrlObject } from 'url';
import { defaultLanguage } from '../../config/i18n';
import { localizePath } from '@/shared/utils/localizePath';

type Href = string | UrlObject;

interface LocalizedLinkProps {
    href: Href;
    children: React.ReactNode;
    className?: string;
    onClick?: React.MouseEventHandler<HTMLAnchorElement>;
    style?: React.CSSProperties;
    'aria-label'?: string;
}

function localizeHref(href: Href, lang: string): Href {
    if (typeof href === 'string') return localizePath(href, lang);

    // UrlObject without a path stays as it is
    if (typeof href?.pathname !== 'string') return href;

    return { ...href, pathname: localizePath(href.pathname, lang) };
}

const LocalizedLink: React.FC<LocalizedLinkProps> = ({
                                                         href,
                                                         children,
                                                         className,
                                                         onClick,
                                                         style,
                                                         'aria-label': ariaLabel,
                                                     }) => {
    const params = useParams();
    const lang = (params?.lang as string) || defaultLanguage;

    const localizedHref = localizeHref(href, lang);

    return (
        <Link href={localizedHref} className={className} onClick={onClick} style={style} aria-label={ariaLabel}>
            {children}
        </Link>
    );
};

export default LocalizedLink;
