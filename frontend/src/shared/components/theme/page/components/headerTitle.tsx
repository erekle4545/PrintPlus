'use client';

import {useLanguage} from "@/context/LanguageContext";
import LocalizedLink from "@/shared/components/LocalizedLink/LocalizedLink";

interface HeaderTitleProps {
    title: string;
    slug: string;
    /** Heading level; the size on the page is the same for both */
    as?: 'h1' | 'h2';
}
export const HeaderTitle = ({ title, slug, as: Heading = 'h1' }: HeaderTitleProps) => {
    const {t} = useLanguage();
    return (
        <div className="text-center">
            <nav>
                <ol className="breadcrumb current-url-box justify-content-center custom-breadcrumb">
                    <li className="breadcrumb-item text_font">
                        <LocalizedLink href="/">{t('home','home')}</LocalizedLink>
                    </li>
                    {slug&&<li
                        className="breadcrumb-item text_font active"
                        aria-current="page"
                    >
                        <LocalizedLink href={slug}>{title}</LocalizedLink>
                    </li>}
                </ol>
            </nav>

            <Heading
                className="h2 fw-bolder title_font_bold"
                data-aos={"fade-up"}
            >
                {title || null}
            </Heading>
        </div>
    );
};
