// Data loaded while rendering on the server
import {cache} from 'react';
import {PageCategory, PageData, PageResponse, PAGE_TEMPLATES, TextPages} from "@/types/page/page";
import {Product} from "@/types/product/productTypes";
import {MenuResponse} from "@/types/menu/menu";
import {SliderResponse} from "@/types/home/home";
import {ContactTypes} from "@/types/contact/contactTypes";
import {Language, SiteData, Translations} from "@/types/siteData";
import {LanguageArr} from "@/shared/utils/mix";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/web';
const TIMEOUT_MS = 8000;

// Menu, dictionary, contact and slider: at most a minute old
const SITE_DATA_TTL = 60;
// Only used for links between languages and the sitemap
export const SEO_TTL = 3600;

// Refreshed at once by src/app/revalidate/route.ts
export const MENU_TAG = 'menu';

type Params = Record<string, string | number>;

/**
 * @param path
 * @param params
 * @param ttl - seconds to cache the answer; without it the answer is always fresh
 * @param tag - name to refresh the cached answer by, before the ttl ends
 * @returns null when the API answers 404, throws on any other failure
 */
async function apiGet<T>(path: string, params: Params = {}, ttl?: number, tag?: string): Promise<T | null> {
    const query = new URLSearchParams(
        Object.entries(params).map(([key, value]) => [key, String(value)])
    ).toString();

    const response = await fetch(`${API_BASE_URL}${path}${query ? `?${query}` : ''}`, {
        headers: {'Accept': 'application/json'},
        signal: AbortSignal.timeout(TIMEOUT_MS),
        ...(ttl ? {next: {revalidate: ttl, tags: tag ? [tag] : []}} : {cache: 'no-store' as const}),
    });

    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status} (${path})`);

    return response.json();
}

async function orNull<T>(request: Promise<T | null>): Promise<T | null> {
    try {
        return await request;
    } catch (error) {
        console.error('Server data error:', error);
        return null;
    }
}

export const getSiteData = cache(async (lang: string): Promise<SiteData | null> => {
    const active = await orNull(
        apiGet<{ data: { languages: Language[] } }>('/languages/active', {}, SITE_DATA_TTL)
    );
    const languages = active?.data?.languages ?? [];
    const language = languages.find((item) => item.code === lang);
    if (!language) return null;

    const params = {language_id: language.id};
    const [translations, menu, contact, slider] = await Promise.all([
        orNull(apiGet<{ data: Translations }>(`/translations/${lang}`, {}, SITE_DATA_TTL)),
        orNull(apiGet<MenuResponse>('/menu', params, SITE_DATA_TTL, MENU_TAG)),
        orNull(apiGet<{ data: ContactTypes }>('/contact', params, SITE_DATA_TTL)),
        orNull(apiGet<SliderResponse>('/slider', params, SITE_DATA_TTL)),
    ]);

    return {
        language,
        languages,
        translations: translations?.data ?? null,
        menu: menu?.data ?? null,
        contact: contact?.data ?? null,
        sliders: slider?.sliders ?? null,
    };
});

export async function getLanguageId(lang: string): Promise<number> {
    return (await getSiteData(lang))?.language.id ?? LanguageArr(lang);
}

export interface HomeData {
    text_pages: TextPages[];
    services: PageData | null;
    featuredProducts: PageCategory[];
    about: TextPages | null;
}

export const getHomeData = cache(async (locale: string, ttl = 1): Promise<HomeData> => {
    const data = await orNull(apiGet<HomeData>('/home', {locale}, ttl));

    return {
        text_pages: data?.text_pages ?? [],
        services: data?.services ?? null,
        featuredProducts: data?.featuredProducts ?? [],
        about: data?.about ?? null,
    };
});

/**
 * Page ("...-p5") or category ("...-c5") by its slug
 */
export const getPageBySlug = cache(async (slug: string, languageId: number, ttl?: number): Promise<PageData | null> => {
    const response = await apiGet<PageResponse>(
        `/pages/${encodeURIComponent(slug)}`, {language_id: languageId}, ttl
    );
    return response?.data ?? null;
});

// Templates that list the products of their category
const TEMPLATES_WITH_PRODUCTS: number[] = [
    PAGE_TEMPLATES.SERVICES.id,
    PAGE_TEMPLATES.CALCULATE.id,
    PAGE_TEMPLATES.PRODUCTS.id,
    PAGE_TEMPLATES.STANDARD_PICTURE.id,
];

export function getTemplateId(page: PageData | PageCategory): number {
    const {template_id, page: parent} = page as Partial<PageData> & Partial<PageCategory>;
    return Number(template_id || parent?.template_id);
}

export async function getPageProducts(page: PageData, languageId: number, ttl?: number): Promise<Product[]> {
    if (!TEMPLATES_WITH_PRODUCTS.includes(getTemplateId(page))) return [];

    return await apiGet<Product[]>(
        '/products', {category_id: page.id, language_id: languageId}, ttl
    ) ?? [];
}

/**
 * Product with its category title and slug in the requested language
 */
export const getProduct = cache(async (slug: string, languageId: number, ttl?: number): Promise<Product | null> => {
    const product = await apiGet<Product>('/product', {slug, language_id: languageId}, ttl);
    if (!product?.category) return product;

    // The product endpoint always gives the category in the first language
    const category = await orNull(
        getPageBySlug(`category-c${product.category_id}`, languageId, SITE_DATA_TTL)
    );
    if (!category?.info) return product;

    return {...product, category: {...product.category, info: {...product.category.info, ...category.info}}};
});
