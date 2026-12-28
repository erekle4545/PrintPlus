'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useHttp } from '@/shared/hooks/useHttp';
import { useRouter, usePathname } from 'next/navigation';
import { Language, SiteData, Translations } from '@/types/siteData';

// Types
interface LanguageContextType {
    currentLanguage: Language | null;
    languages: Language[];
    translations: Translations;
    loading: boolean;
    changeLanguage: (language: Language) => void;
    t: (key: string, fallback?: string) => string;
    /** Loaded on the server; null when it is not there or is for another language */
    siteData: SiteData | null;
}

interface LanguageProviderProps {
    children: ReactNode;
    initialLang?: string;
    initialData?: SiteData | null;
    /** Texts for the words the dictionary does not have */
    defaultTexts?: Translations;
}

interface LanguagesResponse {
    success: boolean;
    data: {
        languages: Language[];
        default: Language;
    };
}

interface TranslationsResponse {
    success: boolean;
    data: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<LanguageProviderProps> = ({
      children,
      initialLang,
      initialData = null,
      defaultTexts = {}
  }) => {
    const [currentLanguage, setCurrentLanguage] = useState<Language | null>(initialData?.language ?? null);
    const [languages, setLanguages] = useState<Language[]>(initialData?.languages ?? []);
    const [loadedTranslations, setTranslations] = useState<Translations>({});
    const [loading, setLoading] = useState<boolean>(!initialData);
    const { sendRequest } = useHttp();
    const router = useRouter();
    const pathname = usePathname();

    // Server data is used only for the language it was loaded in
    const siteData = initialData && initialData.language.id === currentLanguage?.id ? initialData : null;
    const translations = siteData?.translations ?? loadedTranslations;
    const hasServerTranslations = !!siteData?.translations;

    // Load translations function with useCallback
    const loadTranslations = useCallback(async (langCode: string): Promise<void> => {
        try {
            // @ts-ignore
            const result = await sendRequest<TranslationsResponse>({
                url: `/translations/${langCode}`,
                method: 'GET'
            });
            if (result?.success) {
                setTranslations(result.data);
            }
        } catch (error) {
            console.error('Error loading translations:', error);
            setTranslations({});
        }
    }, [sendRequest]);

    // Load languages function with useCallback
    const loadLanguages = useCallback(async (): Promise<void> => {
        try {
            // @ts-ignore
            const result = await sendRequest<LanguagesResponse>({
                url: '/languages/active',
                method: 'GET'
            });

            if (result?.success) {
                setLanguages(result.data.languages);

                // თუ initialLang არის URL-დან
                if (initialLang) {
                    const urlLang = result.data.languages.find(
                        (lang: Language) => lang.code === initialLang
                    );
                    if (urlLang) {
                        setCurrentLanguage(urlLang);
                        setLoading(false);
                        return;
                    }
                }

                // localStorage შემოწმება
                if (typeof window !== 'undefined') {
                    const savedLang = localStorage.getItem('selectedLanguage');
                    if (savedLang) {
                        try {
                            const parsedLang: Language = JSON.parse(savedLang);
                            const langExists = result.data.languages.find(
                                (lang: Language) => lang.id === parsedLang.id
                            );
                            if (langExists) {
                                setCurrentLanguage(parsedLang);
                            } else {
                                setCurrentLanguage(result.data.default);
                            }
                        } catch (e) {
                            console.error('Error parsing saved language:', e);
                            setCurrentLanguage(result.data.default);
                        }
                    } else {
                        setCurrentLanguage(result.data.default);
                    }
                } else {
                    setCurrentLanguage(result.data.default);
                }
            }
        } catch (error) {
            console.error('Error loading languages:', error);
        } finally {
            setLoading(false);
        }
    }, [sendRequest, initialLang]);

    // Load languages on mount
    useEffect(() => {
        if (initialData) {
            setLanguages(initialData.languages);
            setCurrentLanguage(initialData.language);
            setLoading(false);
            return;
        }
        loadLanguages();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loadLanguages, initialData?.language.id]); // დაემატა loadLanguages dependency

    // Load translations when language changes
    useEffect(() => {
        if (currentLanguage) {
            if (!hasServerTranslations) {
                loadTranslations(currentLanguage.code);
            }
            if (typeof window !== 'undefined') {
                localStorage.setItem('selectedLanguage', JSON.stringify(currentLanguage));
            }
        }
    }, [currentLanguage, loadTranslations, hasServerTranslations]); // დაემატა loadTranslations dependency

    const changeLanguage = (language: Language): void => {
        setCurrentLanguage(language);

        // URL-ის შეცვლა
        if (pathname) {
            const segments = pathname.split('/');
            // პირველი segment არის ენის კოდი
            segments[1] = language.code;
            const newPath = segments.join('/');
            router.push(newPath);
        }
    };

    const t = (key: string, fallback?: string): string => {
        return translations[key] || defaultTexts[key] || fallback || key;
    };

    const value: LanguageContextType = {
        currentLanguage,
        languages,
        translations,
        loading,
        changeLanguage,
        t,
        siteData
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = (): LanguageContextType => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within LanguageProvider');
    }
    return context;
};

export type { Language, Translations, LanguageContextType };