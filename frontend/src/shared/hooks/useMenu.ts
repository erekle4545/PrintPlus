// hooks/useMenu.ts
import {axiosInstance} from './useHttp';
import { MenuItem, MenuResponse } from '@/types/menu/menu';
import { useLanguage } from '@/context/LanguageContext';
import { useEffect, useMemo, useState } from 'react';

export const useMenu = () => {
    const { currentLanguage, siteData } = useLanguage();
    const serverMenu = siteData?.menu ?? null;
    const [loadedMenu, setLoadedMenu] = useState<MenuItem[]>([]);
    const [menuLoading, setMenuLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (currentLanguage && !serverMenu) {
            fetchMenu();
        }
    }, [currentLanguage, serverMenu]);

    const fetchMenu = async () => {
        try {
            setMenuLoading(true);
            setError(null);

            const response = await axiosInstance.get<MenuResponse>('/menu', {
                params: {
                    language_id: currentLanguage?.id
                }
            });

            setLoadedMenu(response.data.data || []);
        } catch (err: any) {
            const errorMessage = err.response?.data?.message || 'Failed to load menu';
            setError(errorMessage);
            console.error('Menu fetch error:', err);
        } finally {
            setMenuLoading(false);
        }
    };

    const allItems = serverMenu ?? loadedMenu;
    const loading = !serverMenu && menuLoading;

    const { menu, bottomMenu, bottomMenuRules } = useMemo(() => ({
        menu: allItems.filter((x) => x.type === 1 || x.type === 4),
        bottomMenu: allItems.filter((x) => x.type === 2 || x.type === 4),
        bottomMenuRules: allItems.filter((x) => x.type === 5),
    }), [allItems]);

    return { menu,bottomMenu,bottomMenuRules, loading, error, refetch: fetchMenu };
};