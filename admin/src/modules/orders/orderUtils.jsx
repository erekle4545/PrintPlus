import React from "react";
import { Tag } from "antd";

const tagColors = {
    warning: 'gold',
    info: 'cyan',
    primary: 'blue',
    success: 'green',
    danger: 'red',
};

/** statuses – { [key]: { name, icon, color } } სერვერის კონფიგურაციიდან */
export const StatusTag = ({ statuses, value }) => {
    const status = statuses?.[value];
    return (
        <Tag color={tagColors[status?.color]}>
            {status?.icon} {status?.name || value}
        </Tag>
    );
};

export const statusOptions = (statuses) => Object.entries(statuses ?? {}).map(([key, status]) => ({
    value: key,
    label: `${status.icon ?? ''} ${status.name}`.trim(),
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

export const formatDate = (value, month = 'long') => {
    if (!value) return '';
    return new Date(value).toLocaleDateString('ka-GE', {
        ...(month === 'long' ? { year: 'numeric' } : {}),
        month,
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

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
