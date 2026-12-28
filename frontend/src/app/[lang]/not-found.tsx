"use client";

import React from "react";
import { useLanguage } from "@/context/LanguageContext";
import Cover from "@/shared/components/theme/header/cover/cover";
import { SITE_NAME } from "@/shared/utils/seo";

export default function NotFound() {
    const { t } = useLanguage();

    return (
        <div>
            {/* The title of the layout does not get to this page */}
            <title>{`${t('page_not_found')} | ${SITE_NAME}`}</title>
            <Cover />
            <div className='container text-center p-5' data-aos="fade">
                <h1 className="title_font fw-bolder" style={{color:'#FF5D5D'}}>
                    404
                </h1>
                <h2 className="title_font mb-3">
                    {t('page_not_found', 'page_not_found')}
                </h2>
                <p className="text_font text-muted mb-4">
                    {t('page_not_found_desc', 'page_not_found_desc')}
                </p>

                <img
                    src={'/assets/img/global/404.svg'}
                    alt="404"
                    className="img-fluid mb-4"
                    style={{width: '100%', maxWidth: '400px'}}
                />


            </div>
        </div>
    );
}