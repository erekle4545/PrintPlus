import React from "react";
import { Space, Tag } from "antd";
import dayjs from "dayjs";
import { Banknote, CircleCheck, CircleX, CreditCard, Hourglass, Landmark, RefreshCw, Truck, Undo2 } from "lucide-react";

const tagColors = {
    warning: 'gold',
    info: 'cyan',
    primary: 'blue',
    success: 'green',
    danger: 'red',
};

const statusIcons = {
    pending: <Hourglass />,
    processing: <RefreshCw />,
    shipped: <Truck />,
    delivered: <CircleCheck />,
    cancelled: <CircleX />,
    paid: <CircleCheck />,
    failed: <CircleX />,
    partially_refunded: <Undo2 />,
    refunded: <Undo2 />,
};

export const paymentMethodIcons = {
    cash: <Banknote />,
    card: <CreditCard />,
    bank_transfer: <Landmark />,
};

/** statuses – { [key]: { name, color } } სერვერის კონფიგურაციიდან */
export const StatusTag = ({ statuses, value }) => {
    const status = statuses?.[value];
    return (
        <Tag color={tagColors[status?.color]} icon={statusIcons[value]}>
            {status?.name || value}
        </Tag>
    );
};

export const statusOptions = (statuses) => Object.entries(statuses ?? {}).map(([key, status]) => ({
    value: key,
    label: <Space size={6}>{statusIcons[key]}{status.name}</Space>,
}));

const transactionStatuses = {
    pending: 'მოლოდინში',
    processing: 'მიმდინარეობს',
    completed: 'დასრულებულია',
    failed: 'ვერ განხორციელდა',
    cancelled: 'გაუქმებულია',
};

export const transactionStatus = (status) => transactionStatuses[status] ?? status;

export const formatPrice = (price) => `${(parseFloat(price) || 0).toFixed(2)} ₾`;

/** თვის სახელი dayjs-იდან, რადგან ბრაუზერს ქართული თვეები ხშირად არ აქვს */
export const formatDate = (value, month = 'long') => (
    value ? dayjs(value).format(month === 'long' ? 'D MMMM YYYY, HH:mm' : 'D MMM, HH:mm') : ''
);

/** მასალები/დამატებითი ზოგჯერ მასივად მოდის, ზოგჯერ JSON სტრიქონად – ყოველთვის ტექსტების სიას აბრუნებს */
export const toList = (value) => {
    let data = value;
    if (typeof data === 'string') {
        try {
            data = JSON.parse(data);
        } catch {
            data = [data];
        }
    }
    if (data === null || data === undefined || data === '') return [];
    const items = Array.isArray(data) ? data : typeof data === 'object' ? Object.values(data) : [data];
    return items
        .filter((item) => item !== null && item !== undefined && item !== '')
        .map((item) => (typeof item === 'object' ? item.name ?? item.value ?? JSON.stringify(item) : String(item)));
};
