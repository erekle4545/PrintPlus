'use client';

import { useProduct } from "@/shared/hooks/useProducts";
import TemplateDetailsPageRenderer from "@/shared/components/PageTemplates/TemplateDetailsPageRenderer";
import PageSpinner from '@/shared/components/ui/loader/PageSpinner';
import NotFound from "@/app/[lang]/not-found";

interface DynamicProductClientProps {
    slug: string;
}

/**
 * Loads the product in the browser. Used only when the server could not reach the API.
 */
export default function DynamicProductClient({ slug }: DynamicProductClientProps) {
    const { product, error } = useProduct(slug);

    if (error) return <NotFound/>;

    if (!product) return <PageSpinner />;

    return <TemplateDetailsPageRenderer product={product} />;
}
