import React from "react";
import { formatDate, formatPrice, toList } from "./orderUtils";

/** ბეჭდვის ფანჯარაში ჩასასმელი სტილები */
export const printStyles = `
    body { font-family: 'BPG Nino Mtavruli', Arial, sans-serif; padding: 20px; color: #333; }
    .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 10px; }
    .header h1 { margin: 0; font-size: 24px; }
    .section { margin-bottom: 25px; page-break-inside: avoid; }
    .section-title { font-weight: bold; font-size: 16px; margin-bottom: 10px; border-bottom: 2px solid #333; padding-bottom: 5px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    table, th, td { border: 1px solid #333; }
    th, td { padding: 10px; text-align: left; }
    th { background-color: #f5f5f5; font-weight: bold; }
    .total-row { font-weight: bold; font-size: 16px; background-color: #f9f9f9; }
    .item-details { font-size: 12px; color: #666; margin-top: 5px; }
    @media print { body { margin: 0; } }
`;

const Section = ({ title, children }) => (
    <div className="section">
        <div className="section-title">{title}</div>
        {children}
    </div>
);

/** შეკვეთის დასაბეჭდი ვერსია – უბრალო HTML, რადგან ბეჭდვის ფანჯარაში antd-ის სტილები არ იტვირთება */
const OrderPrint = ({ order, statuses }) => (
    <>
        <div className="header">
            <h1>შეკვეთა #{order.order_number}</h1>
            <p>თარიღი: {formatDate(order.created_at)}</p>
        </div>

        <Section title="მომხმარებლის ინფორმაცია">
            <div className="info-grid">
                <div><b>სახელი:</b> {order.name}</div>
                <div><b>მისამართი:</b> {order.address}</div>
                <div><b>ტელეფონი:</b> {order.phone}</div>
                <div><b>ქალაქი:</b> {order.city}</div>
            </div>
            {order.notes && <p><b>შენიშვნა:</b> {order.notes}</p>}
        </Section>

        <Section title="შეკვეთის ინფორმაცია">
            <div className="info-grid">
                <div><b>შეკვეთის ნომერი:</b> {order.order_number}</div>
                <div><b>გადახდის მეთოდი:</b> {order.payment_details?.payment_method_name || order.payment_method}</div>
                <div><b>სტატუსი:</b> {statuses[order.status]?.name || order.status}</div>
            </div>
        </Section>

        <Section title="პროდუქტები">
            <table>
                <thead>
                <tr>
                    <th>პროდუქტი</th>
                    <th>ფასი</th>
                    <th>რაოდენობა</th>
                    <th>ჯამი</th>
                </tr>
                </thead>
                <tbody>
                {order.items?.map((item, index) => (
                    <tr key={index}>
                        <td>
                            <b>{item.name}</b>
                            {item.color && <div className="item-details">ფერი: {item.color}</div>}
                            {item.size && <div className="item-details">ზომა: {item.size}</div>}
                            {item.print_type && <div className="item-details">ბეჭდვის ტიპი: {item.print_type}</div>}
                            {toList(item.materials).length > 0 && (
                                <div className="item-details">მასალა: {toList(item.materials).join(', ')}</div>
                            )}
                            {toList(item.extras).length > 0 && (
                                <div className="item-details">დამატებითი: {toList(item.extras).join(', ')}</div>
                            )}
                        </td>
                        <td>{formatPrice(item.price)}</td>
                        <td>{item.quantity}</td>
                        <td>{formatPrice(item.price * item.quantity)}</td>
                    </tr>
                ))}
                <tr><td colSpan={3}>ქვეჯამი:</td><td>{formatPrice(order.subtotal)}</td></tr>
                {order.discount > 0 && <tr><td colSpan={3}>ფასდაკლება ({order.promo_code}):</td><td>-{formatPrice(order.discount)}</td></tr>}
                <tr><td colSpan={3}>მიწოდება:</td><td>{formatPrice(order.delivery_cost)}</td></tr>
                <tr className="total-row"><td colSpan={3}>სულ:</td><td>{formatPrice(order.total)}</td></tr>
                </tbody>
            </table>
        </Section>
    </>
);

export default OrderPrint;
