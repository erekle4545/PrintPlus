/** key – ველი პროდუქტის attributes-ში; endpoint – API რესურსი */
export const attributeTypes = [
    {
        key: 'colors',
        endpoint: 'colors',
        showValue: true,
        tabLabel: 'ფერები',
        addLabel: 'ფერის დამატება',
        emptyLabel: 'ფერები არ არის არჩეული',
        pickLabel: 'ფერის არჩევა',
        createLabel: 'ახალი ფერი',
        searchLabel: 'ძებნა ფერის მიხედვით...',
    },
    {
        key: 'sizes',
        endpoint: 'sizes',
        showValue: true,
        tabLabel: 'ზომები',
        addLabel: 'ზომის დამატება',
        emptyLabel: 'ზომები არ არის არჩეული',
        pickLabel: 'ზომის არჩევა',
        createLabel: 'ახალი ზომა',
        searchLabel: 'ძებნა ზომის მიხედვით...',
    },
    {
        key: 'materials',
        endpoint: 'materials',
        tabLabel: 'მასალები',
        addLabel: 'მასალის დამატება',
        emptyLabel: 'მასალები არ არის არჩეული',
        pickLabel: 'მასალის არჩევა',
        createLabel: 'ახალი მასალა',
        searchLabel: 'ძებნა მასალის მიხედვით...',
    },
    {
        key: 'print_types',
        endpoint: 'print-types',
        tabLabel: 'ბეჭდვის ტიპები',
        addLabel: 'ბეჭდვის ტიპის დამატება',
        emptyLabel: 'ბეჭდვის ტიპები არ არის არჩეული',
        pickLabel: 'ბეჭდვის ტიპის არჩევა',
        createLabel: 'ახალი ბეჭდვის ტიპი',
        searchLabel: 'ძებნა ბეჭდვის ტიპის მიხედვით...',
    },
    {
        key: 'extras',
        endpoint: 'extras',
        tabLabel: 'დამატებითი',
        addLabel: 'დამატებითის დამატება',
        emptyLabel: 'დამატებითი არ არის არჩეული',
        pickLabel: 'დამატებითის არჩევა',
        createLabel: 'ახალი დამატებითი',
        searchLabel: 'ძებნა დამატებითის მიხედვით...',
    },
];

/** ყველა სია ყოველთვის მასივია, რაც არ უნდა დააბრუნოს სერვერმა */
export const normalizeAttributes = (data) => Object.fromEntries(
    attributeTypes.map(({ key }) => [key, Array.isArray(data?.[key]) ? data[key] : []])
);

export const toSelectedItem = (item) => ({
    id: item.id,
    name: item.name,
    value: item.value,
    type: item.type,
    base_price: item.base_price || 0,
    custom_price: item.base_price || 0,
    covers: item.covers || [],
});
