import type {Metadata} from "next";
import {defaultLanguage, isValidLanguage, languages} from "@/shared/config/i18n";
import {PageData} from "@/types/page/page";
import {Product} from "@/types/product/productTypes";
import {SiteData} from "@/types/siteData";
import {getImageUrl} from "@/shared/utils/imageHelper";
import {generateSlug} from "@/shared/utils/mix";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://printplus.ge').replace(/\/+$/, '');
export const SITE_NAME = 'Print Plus';

const SITE_TEXTS: Record<string, { title: string; description: string }> = {
    ka: {
        title: 'Print Plus - სარეკლამო კომპანია',
        description: 'Print Plus - ციფრული და ოფსეტური ბეჭდვა',
    },
    en: {
        title: 'Print Plus - Advertising Company',
        description: 'Print Plus - Digital and Offset Printing',
    },
    ru: {
        title: 'Print Plus - Рекламная компания',
        description: 'Print Plus - Цифровая и офсетная печать',
    },
};

/** Title and description of the site itself */
export function getSiteText(lang: string) {
    return SITE_TEXTS[lang] ?? SITE_TEXTS[defaultLanguage];
}

const OG_LOCALES: Record<string, string> = {ka: 'ka_GE', en: 'en_US', ru: 'ru_RU'};

/** language code -> path of the same page in that language */
export type LanguagePaths = Record<string, string>;

export interface SeoLanguage {
    id: number;
    code: string;
}

/** Languages that have pages on the site and are active in the admin panel */
export function getSeoLanguages(siteData: SiteData | null): SeoLanguage[] {
    return (siteData?.languages ?? []).filter(({code}) => isValidLanguage(code));
}

/** Path without the language: "/brands-c1", or null when there is no translation */
export function getPagePath(page: PageData | null, type: 'p' | 'c'): string | null {
    return page?.info?.slug ? `/${generateSlug(page.info.slug, page.id, type)}` : null;
}

export function getProductPath(product: Product | null): string | null {
    if (!product?.info?.slug || !product.category?.info?.slug) return null;
    return `/${product.category.info.slug}/${generateSlug(product.info.slug, product.id, 'pr')}`;
}

const ENTITIES: Record<string, string> = {
    nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', amp: '&',
    ldquo: '“', rdquo: '”', bdquo: '„', lsquo: '‘', rsquo: '’',
    laquo: '«', raquo: '»', ndash: '–', mdash: '—', hellip: '…',
};

export function toPlainText(html: string | null | undefined, max = 160): string {
    const text = (html ?? '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&#(\d{1,6});/g, (_, code) => String.fromCodePoint(Number(code)))
        .replace(/&([a-z]+);/g, (entity, name) => ENTITIES[name] ?? entity)
        .replace(/\s+/g, ' ')
        .trim();
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** hreflang links; Georgian is the default for every other language */
export function getLanguageLinks(paths: LanguagePaths): Record<string, string> {
    const links = Object.fromEntries(
        Object.entries(paths).map(([code, path]) => [code, `${SITE_URL}${encodeURI(path)}`])
    );
    if (links[defaultLanguage]) links['x-default'] = links[defaultLanguage];
    return links;
}

interface SeoOptions {
    lang: string;
    path: string;
    title: string;
    description?: string | null;
    images?: { path: string }[] | null;
    languagePaths?: LanguagePaths;
    /** Use the title as it is, without " | Print Plus" */
    absoluteTitle?: boolean;
}

export function buildMetadata({lang, path, title, description, images, languagePaths, absoluteTitle}: SeoOptions): Metadata {
    const url = `${SITE_URL}${encodeURI(path)}`;
    const text = toPlainText(description) || title;

    return {
        title: absoluteTitle ? {absolute: title} : title,
        description: text,
        alternates: {
            canonical: url,
            languages: getLanguageLinks(languagePaths ?? {[lang]: path}),
        },
        openGraph: {
            type: 'website',
            siteName: SITE_NAME,
            locale: OG_LOCALES[lang],
            url,
            title,
            description: text,
            images: images?.filter((image) => image.path).slice(0, 4).map((image) => encodeURI(getImageUrl(image.path))) ?? [],
        },
        twitter: {card: 'summary_large_image'},
    };
}

export const HOME_LANGUAGE_PATHS: LanguagePaths = Object.fromEntries(
    languages.map((code) => [code, `/${code}`])
);
