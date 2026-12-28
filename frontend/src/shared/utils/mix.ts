import {MenuItem} from "@/types/menu/menu";

export const  AUTH_SUCCESS_ROUTES = {
    default: '/',
    admin: '/admin',
    user: '/profile',
};


/**
 * generate slug for product and pages
 * @param slug
 * @param id
 * @param type
 */
export function generateSlug(slug: string, id: number | null, type: string): string {

    return slug+`-${type||'p'}`+id;
}


/**
 * link of a menu item: its own one, to its category or to its page
 * @param item
 */
export function getMenuItemSlug(item: MenuItem): string {
    if (item.meta?.custom_link) return item.info?.slug ?? '';

    return item.category_id
        ? generateSlug(item.info?.slug, item.category_id, 'c')
        : generateSlug(item.info?.slug, item.page_id, 'p');
}


/**
 *  languages
 */
type Lang = 'ka' | 'en' | 'ru' | 'de' | 'tr' | 'az';

const LANG_MAP: Record<Lang, number> = {
    ka: 1,
    en: 2,
    ru: 3,
    de: 4,
    tr: 5,
    az: 6,
};

export function LanguageArr(lang: string): number {
    if (lang in LANG_MAP) {
        return LANG_MAP[lang as Lang];
    }

    return 1; // default ka
}


/**
 * address of another site; without "https://" the browser would look for it inside this site
 * @param url
 */
export function externalUrl(url: string): string {
    return /^https?:\/\//i.test(url) ? url : `https://${url.replace(/^\/+/, '')}`;
}
