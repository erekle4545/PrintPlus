import dayjs from "dayjs";
import { formatPrice } from "../orders/orderUtils";

const statuses = {
    off: { label: 'გამორთულია' },
    expired: { label: 'ვადა გაუვიდა', color: 'red' },
    used: { label: 'გამოყენებულია', color: 'orange' },
    soon: { label: 'ჯერ არ დაწყებულა', color: 'blue' },
    active: { label: 'მოქმედებს', color: 'green' },
};

export const promoStatus = (promo) => {
    if (!promo.active) return statuses.off;
    if (promo.ends_at && dayjs(promo.ends_at).isBefore(dayjs())) return statuses.expired;
    if (promo.usage_limit && promo.uses_count >= promo.usage_limit) return statuses.used;
    if (promo.starts_at && dayjs(promo.starts_at).isAfter(dayjs())) return statuses.soon;
    return statuses.active;
};

const day = (value) => dayjs(value).format('DD/MM/YYYY');

export const promoPeriod = ({ starts_at, ends_at }) => {
    if (starts_at && ends_at) return `${day(starts_at)} – ${day(ends_at)}`;
    if (starts_at) return `${day(starts_at)}-დან`;
    if (ends_at) return `${day(ends_at)}-მდე`;
    return 'უვადო';
};

export const promoDiscount = ({ type, value }) => (type === 'percent' ? `${value}%` : formatPrice(value));

/** მინიმალური თანხა და მაქსიმალური ფასდაკლება, თუ მითითებულია */
export const promoTerms = ({ min_total, max_discount }) => [
    max_discount && `მაქს. ${formatPrice(max_discount)}`,
    min_total > 0 && `${formatPrice(min_total)}-დან`,
].filter(Boolean);

/** Excel-ის სვეტები */
export const promoExcelColumns = [
    { title: '№', width: 7, type: 'number', value: (_, index) => index + 1 },
    { title: 'კოდი', width: 26, fontWeight: 'bold', value: (promo) => promo.code },
    { title: 'ფასდაკლება', width: 15, value: promoDiscount },
    { title: 'პირობა', width: 18, wrap: true, value: (promo) => promoTerms(promo).join(', ') },
    { title: 'ვადა', width: 25, value: promoPeriod },
    { title: 'სტატუსი', width: 18, value: (promo) => promoStatus(promo).label },
];
