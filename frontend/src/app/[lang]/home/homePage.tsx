
// app/[lang]/home/homePage.tsx

import React from 'react';
 import OurServices from "@/app/[lang]/home/components/ourServices";
import OurProductsCarousel from "@/app/[lang]/home/components/ourProductsCarousel";
import About from "@/app/[lang]/home/components/about";
import HomeTextPages from "@/app/[lang]/home/components/homeTextPages";
import {getHomeData} from "@/shared/api/server";
import {getSiteText} from "@/shared/utils/seo";

interface HomePageProps {
    lang: string;
}

const HomePage = async ({ lang }: HomePageProps) => {
    // Fetch data on server
    const homeData = await getHomeData(lang);

    return (
        <main className="container">
            <h1 className="visually-hidden">{getSiteText(lang).title}</h1>

            <HomeTextPages
                homeTextPages={homeData?.text_pages}
                locale={lang}
            />

            <OurServices
                services={homeData.services}
            />

            <OurProductsCarousel
                category={homeData.featuredProducts}
                locale={lang}
            />

            <About
                AboutProps={homeData?.about}
            />
        </main>
    );
};

export default HomePage;


