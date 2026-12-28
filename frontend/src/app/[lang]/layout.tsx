import type { Metadata } from "next";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../styles/index.css";
import { CartProvider } from "@/context/CartContext";
import AOSProvider from "@/shared/providers/AOSProvider";
import Header from "@/shared/components/theme/header/header";
import Footer from "@/shared/components/theme/footer/footer";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { notFound } from 'next/navigation';
import { languages, isValidLanguage } from '@/shared/config/i18n';
import {ContactProvider} from "@/context/ContactContext";
import { getSiteData } from "@/shared/api/server";
import { getSiteText, SITE_NAME, SITE_URL } from "@/shared/utils/seo";
import { getMissingTexts } from "@/shared/i18n/defaultTexts";
import ScrollToTop from "@/shared/components/ui/scroll/ScrollToTop";

// Static params generation
export async function generateStaticParams() {
    return languages.map((lang) => ({ lang }));
}

// Metadata per language
export async function generateMetadata({
       params
   }: {
    params: Promise<{ lang: string }>
}): Promise<Metadata> {
    const { lang } = await params; // await დამატებული

    const { title, description } = getSiteText(lang);

    return {
        metadataBase: new URL(SITE_URL),
        title: { default: title, template: `%s | ${SITE_NAME}` },
        description,
    };
}

export default async function LangLayout({
     children,
     params,
 }: {
    children: React.ReactNode;
    params: Promise<{ lang: string }>; // Promise type
}) {
    const { lang } = await params; // await დამატებული

    // შეამოწმეთ ენა
    if (!isValidLanguage(lang)) {
        notFound();
    }

    const siteData = await getSiteData(lang);

    return (
        <html lang={lang}>
        <body>
        <LanguageProvider initialLang={lang} initialData={siteData}
                          defaultTexts={getMissingTexts(lang, siteData?.translations)}>
            <AuthProvider>
                <ContactProvider>
                    <CartProvider>
                        <AOSProvider />
                        <ScrollToTop />
                        <Header />

                        {children}

                        <ToastContainer
                            position="top-right"
                            autoClose={3000}
                            className={'text_font'}
                            toastClassName={'text_font'}
                            theme="light"
                        />
                        <Footer />
                    </CartProvider>
                </ContactProvider>
            </AuthProvider>
        </LanguageProvider>
        </body>
        </html>
    );
}