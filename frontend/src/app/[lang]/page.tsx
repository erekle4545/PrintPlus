import type { Metadata } from "next";
import HomePage from "@/app/[lang]/home/homePage";
import { getSiteData } from "@/shared/api/server";
import { buildMetadata, getSiteText, HOME_LANGUAGE_PATHS } from "@/shared/utils/seo";

interface HomeProps {
    params: Promise<{ lang: string }>;
}

export async function generateMetadata({ params }: HomeProps): Promise<Metadata> {
    const { lang } = await params;
    const siteData = await getSiteData(lang);

    return buildMetadata({
        lang,
        path: `/${lang}`,
        ...getSiteText(lang),
        absoluteTitle: true,
        images: siteData?.sliders?.[0]?.info?.covers,
        languagePaths: HOME_LANGUAGE_PATHS,
    });
}

export default async function Home({ params }: HomeProps) {
    const { lang } = await params;

    return <HomePage lang={lang} />;
}
