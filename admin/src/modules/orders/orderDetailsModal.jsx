import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, Card, Col, Descriptions, Form, Input, InputNumber, Modal, Row, Select, Space, Table, Tag, Tooltip, Typography } from "antd";
import { CreditCard, Landmark, MapPin, Paperclip, Printer, RefreshCw, Undo2 } from "lucide-react";
import { FileEndpoint } from "@/common/envExtetions.js";
import useHttp from "../../store/hooks/http/useHttp";
import toast from "../../components/ui/feedback";
import { FieldBlock } from "../../components/ui/FormFields";
import OrderPrint, { printStyles } from "./OrderPrint";
import { formatDate, formatPrice, paymentMethodIcons, statusOptions, toList, transactionStatus } from "./orderUtils";

const paymentColors = { pending: 'gold', paid: 'green', failed: 'red', partially_refunded: 'cyan', refunded: 'default' };
const transactionColors = { pending: 'gold', processing: 'cyan', completed: 'green', failed: 'red' };

const FileLink = ({ cover, index, large }) => (
    <a
        className={`order-file${large ? ' is-large' : ''}`}
        href={`${FileEndpoint}/${cover.path}`}
        target="_blank"
        rel="noopener noreferrer"
    >
        <img src={`${FileEndpoint}/${large ? cover.path : cover.output_path}`} alt={`ფაილი ${index + 1}`} loading="lazy" />
        <span>{large ? `ფაილი #${index + 1}` : `#${index + 1}`}</span>
        <span>რაოდენობა: {cover.quantity}</span>
    </a>
);

const OrderDetailsModal = ({ open, onClose, order, statuses, onStatusUpdate, loading, onOrderUpdate }) => {
    const printRef = useRef(null);
    const http = useHttp();

    const [checkingId, setCheckingId] = useState(null);
    const [statusCheckResult, setStatusCheckResult] = useState(null);
    // refund: { transaction, amount, reason }
    const [refund, setRefund] = useState(null);
    const [refundLoading, setRefundLoading] = useState(false);

    useEffect(() => {
        setStatusCheckResult(null);
        setRefund(null);
    }, [order?.id, open]);

    const handleCheckPaymentStatus = async (transactionId) => {
        setCheckingId(transactionId);
        setStatusCheckResult(null);
        try {
            const response = await http.post('admin/payment/check-status', { transaction_id: transactionId });
            if (response.data.success) {
                setStatusCheckResult({
                    type: 'success',
                    message: `სტატუსი: ${transactionStatus(response.data.transaction?.status)}`,
                    transaction: response.data.transaction,
                });
                onOrderUpdate?.(order.id);
            } else {
                setStatusCheckResult({ type: 'error', message: response.data.message || 'სტატუსის შემოწმება ვერ მოხერხდა' });
            }
        } catch (err) {
            setStatusCheckResult({ type: 'error', message: err.response?.data?.message || 'შეცდომა სტატუსის შემოწმებისას' });
        } finally {
            setCheckingId(null);
        }
    };

    const handleRefund = async () => {
        setRefundLoading(true);
        try {
            const response = await http.post('admin/payment/refund', {
                transaction_id: refund.transaction.transaction_id,
                amount: parseFloat(refund.amount) || null,
                reason: refund.reason || null,
            });
            if (response.data.success) {
                setRefund(null);
                onOrderUpdate?.(order.id);
                toast.success('თანხა წარმატებით დაბრუნდა');
            } else {
                toast.error(response.data.message || 'რეფანდი ვერ განხორციელდა');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'შეცდომა რეფანდის დროს');
        } finally {
            setRefundLoading(false);
        }
    };

    const handlePrint = () => {
        const windowPrint = window.open('', '', 'width=900,height=650');
        if (!windowPrint) {
            toast.error('ბეჭდვის ფანჯარა ბრაუზერმა დაბლოკა');
            return;
        }
        windowPrint.document.write(`
            <html>
                <head><title>შეკვეთა</title><style>${printStyles}</style></head>
                <body>${printRef.current.innerHTML}</body>
            </html>
        `);
        windowPrint.document.close();
        windowPrint.document.title = `შეკვეთა - ${order.order_number}`;
        windowPrint.focus();
        setTimeout(() => {
            windowPrint.print();
            windowPrint.close();
        }, 250);
    };

    if (!order) return null;

    const payment = order.payment_details || {};
    const transactions = order.transactions_details ?? [];
    const items = order.items ?? [];
    const itemsWithFiles = items.filter((item) => item.covers?.length > 0);

    const paymentItems = [
        {
            key: 'status',
            label: 'გადახდის სტატუსი',
            children: <Tag color={paymentColors[payment.payment_status]}>{payment.payment_status_label || payment.payment_status}</Tag>,
        },
        { key: 'total', label: 'სრული თანხა', children: <strong>{formatPrice(payment.total_amount)}</strong> },
        { key: 'method', label: 'გადახდის მეთოდი', children: <Space size={6}>{paymentMethodIcons[payment.payment_method]}{payment.payment_method_name}</Space> },
        {
            key: 'paid',
            label: 'გადახდილი',
            children: <Typography.Text strong type="success">{formatPrice(payment.paid_amount)}</Typography.Text>,
        },
        ...(payment.paid_at ? [{ key: 'paid_at', label: 'გადახდის თარიღი', children: formatDate(payment.paid_at) }] : []),
        ...(payment.refunded_amount > 0 ? [{
            key: 'refunded',
            label: 'დაბრუნებული',
            children: <Typography.Text strong type="danger">{formatPrice(payment.refunded_amount)}</Typography.Text>,
        }] : []),
        ...(payment.remaining_amount > 0 ? [{
            key: 'remaining',
            label: 'დარჩენილი',
            children: <Typography.Text strong type="warning">{formatPrice(payment.remaining_amount)}</Typography.Text>,
        }] : []),
    ];

    const customerItems = [
        { key: 'name', label: 'სახელი', children: order.name },
        { key: 'phone', label: 'ტელეფონი', children: order.phone },
        { key: 'address', label: 'მისამართი', children: order.address },
        { key: 'city', label: 'ქალაქი', children: order.city },
        ...(order.latitude && order.longitude ? [{
            key: 'map',
            label: 'კოორდინატები',
            children: (
                <Space wrap>
                    <span>{order.latitude} / {order.longitude}</span>
                    <a
                        href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <MapPin /> რუკაზე ნახვა
                    </a>
                </Space>
            ),
        }] : []),
        ...(order.notes ? [{ key: 'notes', label: 'შენიშვნა', children: order.notes }] : []),
    ];

    const orderItems = [
        { key: 'number', label: 'შეკვეთის ნომერი', children: order.order_number },
        { key: 'date', label: 'თარიღი', children: formatDate(order.created_at) },
        {
            key: 'status',
            label: 'სტატუსი',
            children: (
                <Select
                    style={{ width: '100%', maxWidth: 260 }}
                    aria-label="შეკვეთის სტატუსი"
                    value={order.status}
                    disabled={loading}
                    loading={loading}
                    options={statusOptions(statuses)}
                    onChange={(value) => onStatusUpdate(order.id, value)}
                />
            ),
        },
        { key: 'method', label: 'გადახდის მეთოდი', children: payment.payment_method_name || order.payment_method },
    ];

    const transactionColumns = [
        { title: 'ID', dataIndex: 'transaction_id', render: (value) => <Typography.Text code>{value}</Typography.Text> },
        {
            title: 'ტიპი',
            dataIndex: 'type',
            render: (type) => <Tag color={type === 'payment' ? 'blue' : 'default'}>{type === 'payment' ? 'გადახდა' : 'დაბრუნება'}</Tag>,
        },
        { title: 'თანხა', dataIndex: 'amount', render: (value) => <strong>{formatPrice(value)}</strong> },
        { title: 'სტატუსი', dataIndex: 'status', render: (value) => <Tag color={transactionColors[value]}>{transactionStatus(value)}</Tag> },
        { title: 'თარიღი', render: (_, item) => formatDate(item.completed_at || item.initiated_at) },
        {
            title: 'აღწერა',
            render: (_, item) => (
                <>
                    {item.description}
                    {item.error_message && <div><Typography.Text type="danger">{item.error_message}</Typography.Text></div>}
                </>
            ),
        },
        {
            title: 'მოქმედებები',
            align: 'center',
            render: (_, item) => (
                <Space>
                    {(item.status === 'pending' || item.status === 'processing') && (
                        <Tooltip title="სტატუსის შემოწმება">
                            <Button
                                size="small"
                                icon={<RefreshCw />}
                                aria-label="სტატუსის შემოწმება"
                                loading={checkingId === item.transaction_id}
                                disabled={Boolean(checkingId)}
                                onClick={() => handleCheckPaymentStatus(item.transaction_id)}
                            />
                        </Tooltip>
                    )}
                    {item.type === 'payment' && item.status === 'completed' && item.refundable_amount > 0 && (
                        <Tooltip title="თანხის დაბრუნება">
                            <Button
                                size="small"
                                icon={<Undo2 />}
                                aria-label="თანხის დაბრუნება"
                                onClick={() => setRefund({ transaction: item, amount: item.refundable_amount, reason: '' })}
                            />
                        </Tooltip>
                    )}
                </Space>
            ),
        },
    ];

    const productColumns = [
        {
            title: 'პროდუქტი',
            render: (_, item) => (
                <div className="order-product">
                    <strong>{item.name}</strong>
                    <Space size={[4, 4]} wrap>
                        {item.color && <Tag>ფერი: {item.color}</Tag>}
                        {item.size && <Tag>ზომა: {item.size}</Tag>}
                        {item.print_type && <Tag>ბეჭდვის ტიპი: {item.print_type}</Tag>}
                        {toList(item.materials).map((name, index) => <Tag key={`m-${index}`} color="blue">მასალა: {name}</Tag>)}
                        {toList(item.extras).map((name, index) => <Tag key={`e-${index}`} color="green">დამატებითი: {name}</Tag>)}
                    </Space>
                </div>
            ),
        },
        { title: 'ფასი', dataIndex: 'price', width: 110, render: formatPrice },
        { title: 'რაოდენობა', dataIndex: 'quantity', width: 110, align: 'center' },
        { title: 'ჯამი', width: 110, render: (_, item) => <strong>{formatPrice(item.price * item.quantity)}</strong> },
        {
            title: 'ფაილები',
            width: 230,
            render: (_, item) => (item.covers?.length > 0
                ? <div className="order-files">{item.covers.map((cover, index) => <FileLink key={index} cover={cover} index={index} />)}</div>
                : <span className="text-muted">ფაილები არ არის</span>),
        },
    ];

    const summaryRow = (label, value, strong) => (
        <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={3} align="right">{strong ? <strong>{label}</strong> : label}</Table.Summary.Cell>
            <Table.Summary.Cell index={3} colSpan={2}>
                {strong ? <strong style={{ fontSize: 18 }}>{formatPrice(value)}</strong> : formatPrice(value)}
            </Table.Summary.Cell>
        </Table.Summary.Row>
    );

    return (
        <>
            <Modal
                open={open}
                onCancel={onClose}
                centered
                width="min(1400px, 96vw)"
                title={`შეკვეთის დეტალები - ${order.order_number}`}
                styles={{ body: { maxHeight: 'calc(92vh - 130px)', overflowY: 'auto', overflowX: 'hidden' } }}
                footer={[
                    <Button key="print" type="primary" icon={<Printer />} onClick={handlePrint}>ბეჭდვა</Button>,
                    <Button key="close" onClick={onClose}>დახურვა</Button>,
                ]}
            >
                <div className="order-sections">
                    <Card size="small" title={<><CreditCard /> გადახდის ინფორმაცია</>}>
                        <Descriptions size="small" column={{ xs: 1, md: 2 }} items={paymentItems} />
                        {statusCheckResult && (
                            <Alert
                                showIcon
                                closable
                                type={statusCheckResult.type}
                                title={statusCheckResult.message}
                                style={{ marginTop: 12 }}
                                description={statusCheckResult.transaction && (
                                    <>
                                        <div>ტრანზაქცია: {statusCheckResult.transaction.id}</div>
                                        <div>თანხა: {formatPrice(statusCheckResult.transaction.amount)}</div>
                                        {statusCheckResult.transaction.completed_at && (
                                            <div>დასრულდა: {formatDate(statusCheckResult.transaction.completed_at)}</div>
                                        )}
                                    </>
                                )}
                            />
                        )}
                    </Card>

                    {transactions.length > 0 && (
                        <Card
                            size="small"
                            title={<><Landmark /> ტრანზაქციების ისტორია ({payment.transactions_count ?? transactions.length})</>}
                        >
                            <Table
                                rowKey="transaction_id"
                                size="small"
                                columns={transactionColumns}
                                dataSource={transactions}
                                pagination={false}
                                scroll={{ x: 'max-content', y: 260 }}
                            />
                        </Card>
                    )}

                    <Row gutter={[16, 16]}>
                        <Col xs={24} lg={12}>
                            <Card size="small" title="მომხმარებლის ინფორმაცია" style={{ height: '100%' }}>
                                <Descriptions size="small" column={1} items={customerItems} />
                            </Card>
                        </Col>
                        <Col xs={24} lg={12}>
                            <Card size="small" title="შეკვეთის ინფორმაცია" style={{ height: '100%' }}>
                                <Descriptions size="small" column={1} items={orderItems} />
                            </Card>
                        </Col>
                    </Row>

                    <Card size="small" title="პროდუქტები">
                        <Table
                            rowKey="id"
                            size="small"
                            columns={productColumns}
                            dataSource={items}
                            pagination={false}
                            scroll={{ x: 820 }}
                            summary={() => (
                                <Table.Summary>
                                    {summaryRow('ქვეჯამი:', order.subtotal)}
                                    {order.discount > 0 && summaryRow(`ფასდაკლება (${order.promo_code}):`, -order.discount)}
                                    {summaryRow('მიწოდება:', order.delivery_cost)}
                                    {summaryRow('სულ:', order.total, true)}
                                </Table.Summary>
                            )}
                        />
                    </Card>

                    {itemsWithFiles.length > 0 && (
                        <Card size="small" title={<><Paperclip /> მიმაგრებული ფაილები</>}>
                            {itemsWithFiles.map((item, index) => (
                                <div key={item.id ?? index} className="order-file-group">
                                    <strong>{item.name}</strong>
                                    <div className="order-files">
                                        {item.covers.map((cover, coverIndex) => (
                                            <FileLink key={coverIndex} cover={cover} index={coverIndex} large />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </Card>
                    )}
                </div>

                <div hidden ref={printRef}>
                    <OrderPrint order={order} statuses={statuses} />
                </div>
            </Modal>

            <Modal
                open={Boolean(refund)}
                title={<><Undo2 /> თანხის დაბრუნება</>}
                okText={refundLoading ? 'მიმდინარეობს...' : 'თანხის დაბრუნება'}
                cancelText="გაუქმება"
                okButtonProps={{ danger: true, disabled: !refund?.amount || refund.amount <= 0 }}
                confirmLoading={refundLoading}
                onOk={handleRefund}
                onCancel={() => setRefund(null)}
            >
                {refund && (
                    <Form component={false} layout="vertical">
                        <Descriptions
                            size="small"
                            column={1}
                            style={{ marginBottom: 12 }}
                            items={[
                                { key: 'id', label: 'ტრანზაქცია', children: <Typography.Text code>{refund.transaction.transaction_id}</Typography.Text> },
                                { key: 'amount', label: 'გადახდილი თანხა', children: formatPrice(refund.transaction.amount) },
                            ]}
                        />
                        <FieldBlock
                            label="დასაბრუნებელი თანხა"
                            htmlFor="refund-amount"
                            extra={`მაქსიმუმ: ${formatPrice(refund.transaction.refundable_amount)}`}
                        >
                            <InputNumber
                                id="refund-amount"
                                style={{ width: '100%' }}
                                min={0.01}
                                max={refund.transaction.refundable_amount}
                                step={0.01}
                                precision={2}
                                suffix="₾"
                                value={refund.amount}
                                onChange={(amount) => setRefund((prev) => ({ ...prev, amount }))}
                            />
                        </FieldBlock>
                        <FieldBlock label="მიზეზი (არასავალდებულო)" htmlFor="refund-reason">
                            <Input.TextArea
                                id="refund-reason"
                                rows={2}
                                value={refund.reason}
                                onChange={(e) => setRefund((prev) => ({ ...prev, reason: e.target.value }))}
                            />
                        </FieldBlock>
                    </Form>
                )}
            </Modal>
        </>
    );
};

export default OrderDetailsModal;
