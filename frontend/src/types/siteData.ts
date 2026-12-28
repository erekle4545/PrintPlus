import {MenuItem} from "@/types/menu/menu";
import {ContactTypes} from "@/types/contact/contactTypes";
import {SliderData} from "@/types/home/home";

export interface Language {
    id: number;
    label: string;
    code: string;
    location: string;
    default: number;
    status: number;
}

export interface Translations {
    [key: string]: string;
}

/**
 * Data every page needs, loaded on the server by the layout.
 * A field is null when its request failed: the browser then loads it itself.
 */
export interface SiteData {
    language: Language;
    languages: Language[];
    translations: Translations | null;
    menu: MenuItem[] | null;
    contact: ContactTypes | null;
    sliders: SliderData[] | null;
}
