import type { MetadataRoute } from 'next';
import {
    getHomeData, getPageBySlug, getPageProducts, getSiteData, getTemplateId, SEO_TTL,
} from '@/shared/api/server';
import { defaultLanguage } from '@/shared/config/i18n';
import {
    getLanguageLinks, getPagePath, getSeoLanguages, HOME_LANGUAGE_PATHS, LanguagePaths, SeoLanguage, SITE_URL,
} from '@/shared/utils/seo';
import { generateSlug } from '@/shared/utils/mix';
import { MenuItem } from '@/types/menu/menu';
import { PAGE_TEMPLATES, PageData } from '@/types/page/page';

export const revalidate = 3600;

// Products of these templates have their own page
const TEMPLATES_WITH_PRODUCT_PAGES: number[] = [PAGE_TEMPLATES.SERVICES.id, PAGE_TEMPLATES.PRODUCTS.id];

const flattenMenu = (items: MenuItem[]): MenuItem[] =>
    items.flatMap((item) => item.active ? [item, ...flattenMenu(item.children ?? [])] : []);

/** Every public page reachable from the menu and the home page: "p4", "c1", "pr7" -> its path */
async function getLanguagePages({ id: languageId, code }: SeoLanguage): Promise<Map<string, string>> {
    const [siteData, home] = await Promise.all([getSiteData(code), getHomeData(code, SEO_TTL)]);
    const pageIds = new Set<number>();
    const categoryIds = new Set<number>();
    const paths = new Map<string, string>();

    for (const item of flattenMenu(siteData?.menu ?? [])) {
        if (item.category_id) categoryIds.add(item.category_id);
        else if (item.page_id) pageIds.add(item.page_id);
    }
    home.text_pages.forEach((page) => pageIds.add(page.id));
    if (home.about) pageIds.add(home.about.id);
    home.services?.categories?.forEach((category) => categoryIds.add(category.id));
    home.featuredProducts.forEach((category) => categoryIds.add(category.id));

    const load = (type: 'p' | 'c', id: number): Promise<PageData | null> =>
        getPageBySlug(`page-${type}${id}`, languageId, SEO_TTL).catch(() => null);

    for (const id of pageIds) {
        const page = await load('p', id);
        const path = getPagePath(page, 'p');
        if (path) paths.set(`p${id}`, path);
        page?.categories?.forEach((category) => categoryIds.add(category.id));
    }

    for (const id of categoryIds) {
        const category = await load('c', id);
        const path = getPagePath(category, 'c');
        if (!category || !path) continue;
        paths.set(`c${id}`, path);

        if (!TEMPLATES_WITH_PRODUCT_PAGES.includes(getTemplateId(category))) continue;
        const products = await getPageProducts(category, languageId, SEO_TTL).catch(() => []);
        products.forEach((product) => {
            if (!product.info?.slug || !product.status) return;
            paths.set(`pr${product.id}`, `/${category.info.slug}/${generateSlug(product.info.slug, product.id, 'pr')}`);
        });
    }

    return paths;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const seoLanguages = getSeoLanguages(await getSiteData(defaultLanguage));
    const entries = new Map<string, LanguagePaths>([['home', HOME_LANGUAGE_PATHS]]);

    for (const language of seoLanguages) {
        const pages = await getLanguagePages(language);
        pages.forEach((path, key) => {
            entries.set(key, { ...entries.get(key), [language.code]: `/${language.code}${path}` });
        });
    }

    return [...entries.values()].flatMap((languagePaths) => {
        const links = getLanguageLinks(languagePaths);
        return Object.values(languagePaths).map((path) => ({
            url: `${SITE_URL}${encodeURI(path)}`,
            alternates: { languages: links },
        }));
    });
}
