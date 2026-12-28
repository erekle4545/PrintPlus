'use client';

import { usePage } from '@/shared/hooks/usePage';
import { useProducts } from '@/shared/hooks/useProducts';
import TemplateRenderer from '@/shared/components/PageTemplates/TemplateRenderer';
import PageSpinner from '@/shared/components/ui/loader/PageSpinner';
import NotFound from "@/app/[lang]/not-found";

interface DynamicPageClientProps {
    slug: string;
}

/**
 * Loads the page in the browser. Used only when the server could not reach the API.
 */
export default function DynamicPageClient({ slug }: DynamicPageClientProps) {

    const { page, loading, error } = usePage(slug);
    const { products } = useProducts(page?.id);

    if (loading) return <PageSpinner />;

    if (error || !page) {
        return (<NotFound/>);
    }

    return <TemplateRenderer page={page} products={products} />;
}
