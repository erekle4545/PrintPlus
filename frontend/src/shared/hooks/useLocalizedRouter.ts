import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { defaultLanguage } from '@/shared/config/i18n';
import { localizePath } from '@/shared/utils/localizePath';

/** Router that stays in the language of the current page: push("/login") on /en opens /en/login */
export function useLocalizedRouter() {
    const router = useRouter();
    const params = useParams();
    const lang = (params?.lang as string) || defaultLanguage;

    return useMemo(() => ({
        push: (path: string) => router.push(localizePath(path, lang)),
    }), [router, lang]);
}
