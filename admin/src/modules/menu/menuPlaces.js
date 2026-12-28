/**
 * საიტის ადგილები, სადაც მენიუ ჩანს. ტიპი 4 ერთდროულად ორ ადგილას არის: ზედა მენიუში და ფუტერის ნავიგაციაში.
 * ახალი პუნქტი ადგილის პირველ ტიპს იღებს.
 */
export const BOTH_TYPE = 4;

export const menuPlaces = [
    { key: 'header', types: [1, BOTH_TYPE], title: 'ზედა მენიუ', hint: 'საიტის თავში, ყველა გვერდზე' },
    { key: 'navigation', types: [2, BOTH_TYPE], title: 'ფუტერი: საიტის ნავიგაცია', hint: 'საიტის ბოლოში, სვეტი „საიტის ნავიგაცია“' },
    { key: 'links', types: [5], title: 'ფუტერი: სასარგებლო ბმულები', hint: 'საიტის ბოლოში, სვეტი „სასარგებლო ბმულები“' },
    { key: 'hidden', types: [3], title: 'დამალული', hint: 'საიტზე არსად ჩანს' },
];

export const isInPlace = (item, place) => place.types.includes(Number(item.type));

const withType = (item, type) => ({
    id: item.id,
    type,
    children: (item.children ?? []).map((child) => withType(child, type)),
});

/** ერთი ადგილის ახალ თანმიმდევრობას მთელ მენიუში სვამს ისე, რომ დანარჩენი პუნქტები ადგილზე დარჩეს */
export const mergePlace = (allItems, place, placeItems) => {
    const queue = placeItems.map((item) => withType(item, isInPlace(item, place) ? Number(item.type) : place.types[0]));
    const result = [];

    allItems.forEach((item) => {
        if (!isInPlace(item, place)) {
            result.push(withType(item, Number(item.type)));
        } else if (queue.length) {
            result.push(queue.shift());
        }
    });

    return [...result, ...queue];
};
