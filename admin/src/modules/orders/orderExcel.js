import { toList } from "./orderUtils";

const itemDetails = (item) => [
    item.color && `ფერი: ${item.color}`,
    item.size && `ზომა: ${item.size}`,
    item.print_type && `ბეჭდვის ტიპი: ${item.print_type}`,
    toList(item.materials).length > 0 && `მასალა: ${toList(item.materials).join(', ')}`,
    toList(item.extras).length > 0 && `დამატებითი: ${toList(item.extras).join(', ')}`,
].filter(Boolean).join('; ');

/** Excel-ის ორი გვერდი: შეკვეთები და მათი პროდუქტები */
export const orderSheets = (orders, statuses, paymentStatuses) => [
    {
        name: 'შეკვეთები',
        landscape: true,
        rows: orders,
        columns: [
            { title: 'შეკვეთის #', width: 16, fontWeight: 'bold', value: (order) => order.order_number },
            { title: 'თარიღი', width: 18, type: 'date', value: (order) => order.created_at },
            { title: 'სახელი', width: 24, wrap: true, value: (order) => order.name },
            { title: 'ტელეფონი', width: 16, value: (order) => order.phone },
            { title: 'ელფოსტა', width: 28, wrap: true, value: (order) => order.email },
            { title: 'ქალაქი', width: 14, value: (order) => order.city },
            { title: 'მისამართი', width: 32, wrap: true, value: (order) => order.address },
            { title: 'სტატუსი', width: 16, value: (order) => statuses[order.status]?.name ?? order.status },
            { title: 'გადახდის მეთოდი', width: 24, value: (order) => order.payment_method_name },
            { title: 'გადახდის სტატუსი', width: 20, wrap: true, value: (order) => paymentStatuses[order.payment_status]?.name ?? order.payment_status },
            { title: 'პროდუქტები', width: 14, type: 'price', value: (order) => order.subtotal },
            { title: 'ფასდაკლება', width: 14, type: 'price', value: (order) => order.discount },
            { title: 'პრომო კოდი', width: 18, value: (order) => order.promo_code },
            { title: 'მიწოდება', width: 13, type: 'price', value: (order) => order.delivery_cost },
            { title: 'ჯამი', width: 14, type: 'price', fontWeight: 'bold', value: (order) => order.total },
            { title: 'დაბრუნებული', width: 15, type: 'price', value: (order) => order.refunded_amount },
            { title: 'შენიშვნა', width: 30, wrap: true, value: (order) => order.notes },
        ],
    },
    {
        name: 'პროდუქტები',
        landscape: true,
        rows: orders.flatMap((order) => order.items.map((item) => ({ ...item, order }))),
        columns: [
            { title: 'შეკვეთის #', width: 16, fontWeight: 'bold', value: (item) => item.order.order_number },
            { title: 'თარიღი', width: 18, type: 'date', value: (item) => item.order.created_at },
            { title: 'პროდუქტი', width: 34, wrap: true, value: (item) => item.name },
            { title: 'დეტალები', width: 52, wrap: true, value: itemDetails },
            { title: 'რაოდენობა', width: 13, type: 'number', value: (item) => item.quantity },
            { title: 'ფასი', width: 13, type: 'price', value: (item) => item.price },
            { title: 'ჯამი', width: 14, type: 'price', fontWeight: 'bold', value: (item) => item.price * item.quantity },
        ],
    },
];
