import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import DynamicPageClient from './DynamicPageClient';
import TemplateRenderer from '@/shared/components/PageTemplates/TemplateRenderer';
import { getLanguageId, getPageBySlug, getPageProducts, getSiteData, SEO_TTL } from '@/shared/api/server';
import { RESERVED_ROUTES } from '@/shared/config/routes';
import { buildMetadata, getPagePath, getSeoLanguages, LanguagePaths } from '@/shared/utils/seo';
import { PageData } from '@/types/page/page';
import { Product } from '@/types/product/productTypes';

interface DynamicPageProps {
    params: Promise<{
        lang: string;
        category: string;
    }>;
}

// "...-p5" is a page, "...-c5" is a category
const SLUG_PATTERN = /-(p|c)\d+$/;

async function loadPage(slug: string, languageId: number): Promise<{ page: PageData | null; products: Product[] } | null> {
    try {
        const page = await getPageBySlug(slug, languageId);
        return { page, products: page ? await getPageProducts(page, languageId) : [] };
    } catch (error) {
        console.error('Error loading page:', error);
        return null;
    }
}

export default async function DynamicPage({ params }: DynamicPageProps) {
    const { lang, category } = await params;
    const slug = decodeURIComponent(category);

    // If it's a reserved route, let Next.js handle it with its own folder
    if (RESERVED_ROUTES.includes(slug) || !SLUG_PATTERN.test(slug)) {
        notFound();
    }

    const data = await loadPage(slug, await getLanguageId(lang));

    // The API did not answer the server: let the browser load the page itself
    if (!data) return <DynamicPageClient slug={slug} />;

    if (!data.page) notFound();

    return <TemplateRenderer page={data.page} products={data.products} />;
}

export async function generateMetadata({ params }: DynamicPageProps): Promise<Metadata> {
    const { lang, category } = await params;
    const slug = decodeURIComponent(category);
    const type = slug.match(SLUG_PATTERN)?.[1] as 'p' | 'c' | undefined;
    if (!type) return {};

    try {
        const page = await getPageBySlug(slug, await getLanguageId(lang));
        const path = getPagePath(page, type);
        if (!page || !path) return {};

        const languagePaths: LanguagePaths = { [lang]: `/${lang}${path}` };
        await Promise.all(getSeoLanguages(await getSiteData(lang)).map(async ({ id, code }) => {
            if (code === lang) return;
            const translated = getPagePath(
                await getPageBySlug(slug, id, SEO_TTL).catch(() => null), type
            );
            if (translated) languagePaths[code] = `/${code}${translated}`;
        }));

        return buildMetadata({
            lang,
            path: `/${lang}${path}`,
            title: page.info.title,
            description: page.info.description || page.info.text,
            images: page.info.covers,
            languagePaths,
        });
    } catch (error) {
        console.error('Error loading page metadata:', error);
        return {};
    }
}
