import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import DynamicProductClient from './DynamicProductClient';
import TemplateDetailsPageRenderer from "@/shared/components/PageTemplates/TemplateDetailsPageRenderer";
import { getLanguageId, getProduct, getSiteData, SEO_TTL } from '@/shared/api/server';
import { RESERVED_ROUTES } from '@/shared/config/routes';
import { buildMetadata, getProductPath, getSeoLanguages, LanguagePaths } from '@/shared/utils/seo';

interface DynamicPageProps {
    params: Promise<{
        lang: string;
        slug: string;
    }>;
}

// Server Component
export default async function DynamicPageSlug({ params }: DynamicPageProps) {
    const { lang, slug: rawSlug } = await params;
    const slug = decodeURIComponent(rawSlug);

    // If it's a reserved route, let Next.js handle it with its own folder
    if (RESERVED_ROUTES.includes(slug)) {
        notFound();
    }

    // undefined: the API did not answer the server, let the browser load the product itself
    const product = await getProduct(slug, await getLanguageId(lang)).catch((error) => {
        console.error('Error fetching product:', error);
        return undefined;
    });

    if (product === undefined) return <DynamicProductClient slug={slug} />;

    if (!product?.info) notFound();

    // Pass product to Template Renderer which will choose the right template
    return <TemplateDetailsPageRenderer product={product} />;
}

export async function generateMetadata({ params }: DynamicPageProps): Promise<Metadata> {
    const { lang, slug: rawSlug } = await params;
    const slug = decodeURIComponent(rawSlug);

    try {
        const product = await getProduct(slug, await getLanguageId(lang));
        const path = getProductPath(product);
        if (!product || !path) return {};

        const languagePaths: LanguagePaths = { [lang]: `/${lang}${path}` };
        await Promise.all(getSeoLanguages(await getSiteData(lang)).map(async ({ id, code }) => {
            if (code === lang) return;
            const translated = await getProduct(slug, id, SEO_TTL).catch(() => null);
            const translatedPath = getProductPath(translated);
            // Without a translation the API answers in another language
            if (translatedPath && Number(translated?.info.language_id) === id) {
                languagePaths[code] = `/${code}${translatedPath}`;
            }
        }));

        return buildMetadata({
            lang,
            path: `/${lang}${path}`,
            title: product.info.name,
            description: product.info.description,
            images: product.info.covers,
            languagePaths,
        });
    } catch (error) {
        console.error('Error loading product metadata:', error);
        return {};
    }
}
