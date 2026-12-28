import { defaultLanguage, isValidLanguage } from '@/shared/config/i18n';

/** Language in the path: "/en/cart" -> "en"; the default one when there is none */
export function getPathLanguage(pathname: string): string {
    const lang = pathname.split('/')[1] ?? '';
    return isValidLanguage(lang) ? lang : defaultLanguage;
}

/** Tells the API which language to come back to after Google or Facebook login */
export function rememberLoginLanguage() {
    const { pathname, hostname } = window.location;
    document.cookie = `language=${getPathLanguage(pathname)}; path=/; max-age=3600; samesite=lax; domain=${hostname.replace(/^www\./, '')}`;
}

/** Adds the language to a path of this site: "/login" -> "/en/login" */
export function localizePath(path: string, lang: string): string {
    if (!path) return `/${lang}`;
    if (/^(https?:\/\/|mailto:|tel:|#)/.test(path)) return path;

    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (normalized === '/') return `/${lang}`;

    // Already has a language
    if (isValidLanguage(normalized.split(/[/?#]/)[1])) return normalized;

    return `/${lang}${normalized}`;
}
