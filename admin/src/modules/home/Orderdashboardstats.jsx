import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, Col, Row, Spin, Table } from "antd";
import { CheckCircleOutlined, ClockCircleOutlined, HourglassOutlined, ShoppingCartOutlined, UndoOutlined, WalletOutlined } from "@ant-design/icons";
import useHttp from "../../store/hooks/http/useHttp";
import StatCard from "../../components/ui/StatCard";
import { formatDate, formatPrice, StatusTag } from "../orders/orderUtils";

const OrderDashboardStats = () => {
    const http = useHttp();
    const [statistics, setStatistics] = useState(null);
    const [recentOrders, setRecentOrders] = useState([]);
    const [statuses, setStatuses] = useState({});
    const [loading, setLoading] = useState(true);

    const load = (url, params, onSuccess) => http.get(url, { params }).then((response) => {
        if (response.status === 200 && response.data.success) {
            onSuccess(response.data.data);
        }
    }).catch((err) => {
        console.error(err);
    });

    useEffect(() => {
        load('admin/orders/statistics', undefined, setStatistics).finally(() => setLoading(false));
        load('admin/orders', { per_page: 5 }, (data) => setRecentOrders(data.data || []));
        load('admin/orders/config/statuses', undefined, setStatuses);
    }, []);

    if (loading) return <div className="center-box"><Spin size="large" /></div>;
    if (!statistics) return null;

    const totalOrders = parseFloat(statistics.total_orders) || 0;
    const paidCount = parseFloat(statistics.paid_orders_count) || 0;
    const pendingCount = parseFloat(statistics.pending_payments_count) || 0;
    const percentOf = (count) => (totalOrders > 0 ? (count / totalOrders) * 100 : 0);

    const cards = [
        { title: 'სულ შეკვეთები', value: totalOrders, icon: <ShoppingCartOutlined />, color: '#2f6fed' },
        {
            title: 'გადახდილი',
            value: paidCount,
            icon: <CheckCircleOutlined />,
            color: '#28a745',
            percent: percentOf(paidCount),
            note: totalOrders > 0 ? `${percentOf(paidCount).toFixed(1)}% შეკვეთებიდან` : '',
        },
        { title: 'მოლოდინში', value: pendingCount, icon: <ClockCircleOutlined />, color: '#d4a017', percent: percentOf(pendingCount) },
        { title: 'გადახდილი თანხა', value: statistics.total_paid_amount, icon: <WalletOutlined />, color: '#17a2b8', suffix: '₾', decimals: 2 },
        { title: 'მოლოდინში თანხა', value: statistics.total_pending_payments, icon: <HourglassOutlined />, color: '#fd7e14', suffix: '₾', decimals: 2 },
        { title: 'დაბრუნებული', value: statistics.total_refunded_amount, icon: <UndoOutlined />, color: '#6c757d', suffix: '₾', decimals: 2 },
    ];

    const columns = [
        { title: 'შეკვეთის #', dataIndex: 'order_number', render: (value) => <strong>{value}</strong> },
        { title: 'კლიენტი', dataIndex: 'name' },
        { title: 'სტატუსი', dataIndex: 'status', render: (value) => <StatusTag statuses={statuses} value={value} /> },
        { title: 'ჯამი', dataIndex: 'total', render: formatPrice },
        { title: 'თარიღი', dataIndex: 'created_at', render: (value) => formatDate(value, 'short') },
    ];

    return (
        <>
            <Row gutter={[16, 16]} className="stat-row">
                {cards.map((card) => (
                    <Col key={card.title} xs={24} sm={12} md={8} xxl={4}><StatCard {...card} /></Col>
                ))}
            </Row>
            <Card
                title="ბოლო შეკვეთები"
                extra={<Link to="/orders">ყველას ნახვა →</Link>}
                style={{ marginBottom: 16 }}
            >
                <Table
                    rowKey="id"
                    size="middle"
                    columns={columns}
                    dataSource={recentOrders}
                    pagination={false}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'შეკვეთები ჯერ არ არის' }}
                />
            </Card>
        </>
    );
};

export default OrderDashboardStats;
