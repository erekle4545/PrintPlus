import React, { useEffect, useRef, useState } from "react";
import { Button, Card, Col, DatePicker, Form, Input, Row, Select, Space, Statistic, Table, Tooltip } from "antd";
import dayjs from "dayjs";
import { BrushCleaning, Eye, FileSpreadsheet, Search, Trash2 } from "lucide-react";
import useHttp from "../../store/hooks/http/useHttp";
import { requestErrorAlert } from "../../store/hooks/global/useAlert";
import useUrlParam from "../../store/hooks/global/useUrlParam";
import toast, { feedback } from "../../components/ui/feedback";
import { FieldBlock } from "../../components/ui/FormFields";
import exportExcel from "../../common/exportExcel";
import OrderDetailsModal from "./orderDetailsModal.jsx";
import { orderSheets } from "./orderExcel";
import { formatDate, formatPrice, statusOptions, StatusTag } from "./orderUtils";

const ALL = { value: '', label: 'ყველა' };
const DEFAULT_FILTERS = { status: '', paymentStatus: '', search: '', from: null, to: null };

/** სერვერზე გასაგზავნი ფილტრები – სიისთვისაც და Excel-ისთვისაც */
const filterParams = (query) => ({
    status: query.status || null,
    payment_status: query.paymentStatus || null,
    search: query.search || null,
    from: query.from?.startOf('day').toISOString(),
    to: query.to?.endOf('day').toISOString(),
});

const OrderList = () => {
    const http = useHttp();
    const requestId = useRef(0);

    const [orders, setOrders] = useState([]);
    const [statuses, setStatuses] = useState({});
    const [paymentStatuses, setPaymentStatuses] = useState({});
    const [statistics, setStatistics] = useState({});
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [total, setTotal] = useState(0);
    const [selected, setSelected] = useState([]);
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [query, setQuery] = useState({ page: 1, perPage: 15, ...DEFAULT_FILTERS });

    const load = (url, onSuccess) => http.get(url).then((response) => {
        if (response.status === 200 && response.data.success) {
            onSuccess(response.data.data);
        }
    }).catch((err) => {
        console.error(err);
    });

    const getStatistics = () => load('admin/orders/statistics', setStatistics);

    const getOrders = () => {
        const current = ++requestId.current;
        setLoading(true);
        http.get(`admin/orders?page=${query.page}`, {
            params: {
                per_page: query.perPage,
                ...filterParams(query),
            }
        }).then((response) => {
            if (current !== requestId.current) return;
            if (response.status === 200 && response.data.success) {
                const result = response.data.data;
                if (!result.data.length && query.page > 1 && result.last_page < query.page) {
                    setQuery((prev) => ({ ...prev, page: Math.max(result.last_page, 1) }));
                    return;
                }
                setOrders(result.data);
                setTotal(result.total);
            }
        }).catch((err) => {
            if (current === requestId.current) requestErrorAlert(err);
        }).finally(() => {
            if (current === requestId.current) setLoading(false);
        });
    };

    const fetchOrder = (orderId) => http.get(`admin/orders/${orderId}`).then((response) => {
        if (response.status === 200 && response.data.success) {
            setSelectedOrder(response.data.data);
            return true;
        }
        return false;
    }).catch((err) => {
        requestErrorAlert(err);
        return false;
    });

    const viewOrder = async (orderId) => {
        if (await fetchOrder(orderId)) setShowModal(true);
    };

    // გადახდის სტატუსის შემოწმების ან თანხის დაბრუნების შემდეგ მონაცემები უნდა განახლდეს
    const refreshOrder = (orderId) => {
        fetchOrder(orderId);
        getOrders();
        getStatistics();
    };

    const updateOrderStatus = (orderId, newStatus) => {
        setStatusUpdating(true);
        http.put(`admin/orders/${orderId}/status`, {
            status: newStatus
        }).then((response) => {
            if (response.status === 200 && response.data.success) {
                toast.success('შეკვეთა წარმატებით განახლდა');
                getOrders();
                getStatistics();
                // პასუხში ტრანზაქციები არ მოდის, ამიტომ არსებულ მონაცემებს ვავსებთ
                setSelectedOrder((prev) => (prev?.id === orderId ? { ...prev, ...response.data.data } : prev));
            }
        }).catch(requestErrorAlert).finally(() => {
            setStatusUpdating(false);
        });
    };

    const deleteOrders = async (ids) => {
        try {
            for (const id of ids) {
                await http.delete(`admin/orders/${id}`);
                setSelected((prev) => prev.filter((item) => item !== id));
            }
            toast.success(ids.length > 1 ? 'შეკვეთები წარმატებით წაიშალა' : 'შეკვეთა წარმატებით წაიშალა');
        } catch (err) {
            requestErrorAlert(err);
        } finally {
            getOrders();
            getStatistics();
        }
    };

    const confirmDelete = (ids) => {
        feedback.modal.confirm({
            title: 'შეკვეთის წაშლა',
            centered: true,
            content: (
                <>
                    <p>
                        {ids.length > 1
                            ? `დარწმუნებული ხართ, რომ გსურთ მონიშნული ${ids.length} შეკვეთის წაშლა?`
                            : 'დარწმუნებული ხართ, რომ გსურთ ამ შეკვეთის წაშლა?'}
                    </p>
                    <p style={{ color: '#cf1322' }}>ეს მოქმედება შეუქცევადია!</p>
                </>
            ),
            okText: 'წაშლა',
            cancelText: 'გაუქმება',
            okButtonProps: { danger: true },
            onOk: () => deleteOrders(ids),
        });
    };

    // მონიშნული შეკვეთები, ან თუ არაფერია მონიშნული – ყველა, რაც ფილტრით მოიძებნა
    const downloadExcel = async () => {
        setExporting(true);
        try {
            const { data } = await http.get('admin/orders/export', {
                params: selected.length ? { ids: selected } : filterParams(query),
            });
            await exportExcel(`შეკვეთები ${dayjs().format('DD-MM-YYYY')}`, orderSheets(data, statuses, paymentStatuses));
        } catch (err) {
            requestErrorAlert(err);
        } finally {
            setExporting(false);
        }
    };

    const changeQuery = (changes) => setQuery((prev) => ({ ...prev, page: 1, ...changes }));

    const clear = () => {
        setSearchInput('');
        changeQuery(DEFAULT_FILTERS);
    };

    useUrlParam('search', (search) => {
        setSearchInput(search);
        changeQuery({ ...DEFAULT_FILTERS, search });
    });
    useUrlParam('order', viewOrder);

    useEffect(() => {
        if (searchInput === query.search) return undefined;
        const timer = setTimeout(() => changeQuery({ search: searchInput }), 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        setSelected([]);
        getOrders();
    }, [query]);

    useEffect(() => {
        load('admin/orders/config/statuses', setStatuses);
        load('admin/orders/config/payment-statuses', setPaymentStatuses);
        getStatistics();
    }, []);

    const columns = [
        { title: 'ID', dataIndex: 'id', width: 70, align: 'center' },
        { title: 'შეკვეთის #', dataIndex: 'order_number', render: (value) => <strong>{value}</strong> },
        { title: 'სახელი', dataIndex: 'name' },
        { title: 'ტელეფონი', dataIndex: 'phone' },
        { title: 'ქალაქი', dataIndex: 'city' },
        { title: 'შეკვეთის სტატუსი', dataIndex: 'status', render: (value) => <StatusTag statuses={statuses} value={value} /> },
        { title: 'გადახდის სტატუსი', dataIndex: 'payment_status', render: (value) => <StatusTag statuses={paymentStatuses} value={value} /> },
        { title: 'ჯამი', dataIndex: 'total', render: (value) => <strong>{formatPrice(value)}</strong> },
        { title: 'თარიღი', dataIndex: 'created_at', render: (value) => formatDate(value) },
        {
            title: '',
            key: 'actions',
            fixed: 'right',
            align: 'right',
            width: 110,
            render: (_, order) => (
                <Space>
                    <Tooltip title="ნახვა">
                        <Button icon={<Eye />} aria-label="ნახვა" onClick={() => viewOrder(order.id)} />
                    </Tooltip>
                    <Tooltip title="წაშლა">
                        <Button danger icon={<Trash2 />} aria-label="წაშლა" onClick={() => confirmDelete([order.id])} />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    const statisticCards = [
        { title: 'სულ შეკვეთები', value: statistics.total_orders || 0 },
        { title: 'გადახდილი', value: statistics.paid_orders_count || 0, note: formatPrice(statistics.total_paid_amount), color: '#28a745' },
        { title: 'მოლოდინში', value: statistics.pending_payments_count || 0, note: formatPrice(statistics.total_pending_payments), color: '#d48806' },
        { title: 'დაბრუნებული', value: formatPrice(statistics.total_refunded_amount), color: '#08979c' },
    ];

    return (
        <>
            {Object.keys(statistics).length > 0 && (
                <Row gutter={[16, 16]} className="stat-row">
                    {statisticCards.map((card) => (
                        <Col key={card.title} xs={12} lg={6}>
                            <Card size="small" className="stat-card">
                                <Statistic title={card.title} value={card.value} styles={{ content: { color: card.color } }} />
                                {card.note && <div className="text-muted">{card.note}</div>}
                            </Card>
                        </Col>
                    ))}
                </Row>
            )}

            <Card title="შეკვეთები">
                <Form component={false} layout="vertical">
                    <Row gutter={12} align="bottom">
                        <Col xs={24} lg={8}>
                            <FieldBlock label="ძებნა" htmlFor="order-search">
                                <Input
                                    id="order-search"
                                    allowClear
                                    prefix={<Search />}
                                    placeholder="ძებნა"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                />
                            </FieldBlock>
                        </Col>
                        <Col xs={24} sm={12} lg={4}>
                            <FieldBlock label="შეკვეთის სტატუსი" htmlFor="order-status">
                                <Select
                                    id="order-status"
                                    value={query.status}
                                    options={[ALL, ...statusOptions(statuses)]}
                                    onChange={(status) => changeQuery({ status })}
                                />
                            </FieldBlock>
                        </Col>
                        <Col xs={24} sm={12} lg={4}>
                            <FieldBlock label="გადახდის სტატუსი" htmlFor="order-payment-status">
                                <Select
                                    id="order-payment-status"
                                    value={query.paymentStatus}
                                    options={[ALL, ...statusOptions(paymentStatuses)]}
                                    onChange={(paymentStatus) => changeQuery({ paymentStatus })}
                                />
                            </FieldBlock>
                        </Col>
                        <Col xs={12} lg={4}>
                            <FieldBlock label="დღიდან" htmlFor="order-from">
                                <DatePicker
                                    id="order-from"
                                    style={{ width: '100%' }}
                                    format="DD/MM/YYYY"
                                    value={query.from}
                                    maxDate={query.to ?? undefined}
                                    onChange={(from) => changeQuery({ from })}
                                />
                            </FieldBlock>
                        </Col>
                        <Col xs={12} lg={4}>
                            <FieldBlock label="დღემდე" htmlFor="order-to">
                                <DatePicker
                                    id="order-to"
                                    style={{ width: '100%' }}
                                    format="DD/MM/YYYY"
                                    value={query.to}
                                    minDate={query.from ?? undefined}
                                    onChange={(to) => changeQuery({ to })}
                                />
                            </FieldBlock>
                        </Col>
                    </Row>
                </Form>

                <Space wrap className="list-actions">
                    <Button icon={<BrushCleaning />} onClick={clear}>გასუფთავება</Button>
                    <Button icon={<FileSpreadsheet />} loading={exporting} disabled={!total} onClick={downloadExcel}>
                        {selected.length ? `მონიშნულის Excel (${selected.length})` : `Excel-ში გადმოწერა (${total})`}
                    </Button>
                    {selected.length > 0 && (
                        <Button danger icon={<Trash2 />} onClick={() => confirmDelete(selected)}>
                            მონიშნულის წაშლა ({selected.length})
                        </Button>
                    )}
                </Space>

                <Table
                    rowKey="id"
                    size="middle"
                    columns={columns}
                    dataSource={orders}
                    loading={loading}
                    scroll={{ x: 'max-content' }}
                    rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
                    locale={{ emptyText: 'შეკვეთები არ არის...' }}
                    pagination={{
                        current: query.page,
                        pageSize: query.perPage,
                        total,
                        showSizeChanger: true,
                        pageSizeOptions: [10, 15, 25, 50],
                        showTotal: (count) => `სულ: ${count}`,
                        onChange: (page, perPage) => setQuery((prev) => ({
                            ...prev,
                            page: perPage !== prev.perPage ? 1 : page,
                            perPage,
                        })),
                    }}
                />
            </Card>

            <OrderDetailsModal
                open={showModal}
                onClose={() => setShowModal(false)}
                order={selectedOrder}
                statuses={statuses}
                onStatusUpdate={updateOrderStatus}
                loading={statusUpdating}
                onOrderUpdate={refreshOrder}
            />
        </>
    );
};

export default OrderList;
