import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Button, Col, Input, Row, Select, Space, Switch, Table, Tag, Typography } from "antd";
import { FileSpreadsheet, List, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { translate } from "../../store/hooks/useMix";
import { Context } from "../../store/context/context";
import useHttp from "../../store/hooks/http/useHttp";
import { deleteAlert, requestErrorAlert } from "../../store/hooks/global/useAlert";
import useUrlParam from "../../store/hooks/global/useUrlParam";
import PageCard from "../../components/ui/PageCard";
import toast from "../../components/ui/feedback";
import { formatPrice } from "../orders/orderUtils";
import PromoDrawer from "./PromoDrawer";
import PromoHelp from "./PromoHelp";
import exportExcel from "../../common/exportExcel";
import { promoDiscount, promoExcelColumns, promoPeriod, promoStatus, promoTerms } from "./promoUtils";

const PromoCodes = () => {
    const { state } = useContext(Context);
    const http = useHttp();
    const requestId = useRef(0);
    const [rows, setRows] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [query, setQuery] = useState({ page: 1, pageSize: 20, search: '', batch: null });
    const [batches, setBatches] = useState([]);
    const [exporting, setExporting] = useState(false);
    const [editing, setEditing] = useState(null);

    const filters = { search: query.search || undefined, batch: query.batch || undefined };
    const changeQuery = (changes) => setQuery((prev) => ({ ...prev, page: 1, ...changes }));

    const loadData = useCallback(() => {
        const current = ++requestId.current;
        setLoading(true);
        http.get('promo-codes', { params: { page: query.page, per_page: query.pageSize, ...filters } }).then(({ data }) => {
            if (current !== requestId.current) return;
            if (!data.data.length && query.page > 1) {
                setQuery((prev) => ({ ...prev, page: Math.max(1, data.last_page) }));
                return;
            }
            setRows(data.data);
            setTotal(data.total);
        }).catch(requestErrorAlert).finally(() => {
            if (current === requestId.current) setLoading(false);
        });
    }, [query]);

    const loadBatches = () => http.get('promo-codes/batches').then(({ data }) => setBatches(data)).catch(requestErrorAlert);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        loadBatches();
    }, []);

    useUrlParam('search', (search) => {
        setSearchInput(search);
        changeQuery({ search, batch: null });
    });

    useEffect(() => {
        const search = searchInput.trim();
        if (search === query.search) return undefined;
        const timer = setTimeout(() => changeQuery({ search }), 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const switchActive = (promo, active) => http.put(`promo-codes/${promo.id}`, { ...promo, active })
        .then(loadData)
        .catch(requestErrorAlert);

    const deleteRow = (id) => http.delete(`promo-codes/${id}`).then(() => {
        loadData();
        loadBatches();
    }).catch(requestErrorAlert);

    const deleteBatch = (batch) => http.delete('promo-codes/batches', { params: { batch } }).then(({ data }) => {
        toast.success(`წაიშალა ${data.deleted} კოდი`);
        changeQuery({ batch: null });
        loadBatches();
    }).catch(requestErrorAlert);

    const downloadExcel = async () => {
        setExporting(true);
        try {
            const { data } = await http.get('promo-codes/export', { params: filters });
            await exportExcel(query.batch || 'პრომო კოდები', [{ name: 'პრომო კოდები', rows: data, columns: promoExcelColumns }]);
        } catch (err) {
            requestErrorAlert(err);
        } finally {
            setExporting(false);
        }
    };

    const columns = [
        {
            title: 'კოდი',
            dataIndex: 'code',
            render: (code, promo) => (
                <>
                    <Typography.Text strong copyable={{ tooltips: ['კოპირება', 'დაკოპირდა'] }}>{code}</Typography.Text>
                    {promo.batch && <div className="text-muted promo-note">სია: {promo.batch}</div>}
                    {promo.note && <div className="text-muted promo-note">{promo.note}</div>}
                </>
            ),
        },
        {
            title: 'ფასდაკლება',
            dataIndex: 'value',
            render: (_, promo) => (
                <>
                    <strong>{promoDiscount(promo)}</strong>
                    {promoTerms(promo).map((term) => <div key={term} className="text-muted">{term}</div>)}
                </>
            ),
        },
        {
            title: 'გამოყენება',
            dataIndex: 'uses_count',
            render: (count, promo) => (
                <>
                    {count} / {promo.usage_limit ?? '∞'}
                    {promo.usage_limit_per_user && <div className="text-muted">ერთ ადამიანს: {promo.usage_limit_per_user}</div>}
                </>
            ),
        },
        { title: 'ჯამში დაკლდა', dataIndex: 'uses_sum_discount', render: formatPrice },
        { title: 'ვადა', key: 'period', render: (_, promo) => promoPeriod(promo) },
        { title: 'სტატუსი', key: 'status', render: (_, promo) => <Tag color={promoStatus(promo).color}>{promoStatus(promo).label}</Tag> },
        {
            title: '',
            key: 'actions',
            align: 'right',
            render: (_, promo) => (
                <Space>
                    <Switch size="small" checked={promo.active} aria-label="ჩართვა ან გამორთვა" onChange={(active) => switchActive(promo, active)} />
                    <Button icon={<Pencil />} aria-label="რედაქტირება" onClick={() => setEditing(promo)} />
                    <Button danger icon={<Trash2 />} aria-label="წაშლა" onClick={() => deleteAlert(promo.id, deleteRow)} />
                </Space>
            ),
        },
    ];

    return (
        <PageCard
            lang={false}
            title={translate('promoCodes', state.lang.code)}
            extra={(
                <>
                    <Button icon={<List />} onClick={() => setEditing({ bulk: true })}>სიის შექმნა</Button>
                    <Button type="primary" icon={<Plus />} onClick={() => setEditing({})}>კოდის დამატება</Button>
                </>
            )}
        >
            <PromoHelp />
            <Row gutter={[12, 12]} className="filter-row">
                <Col xs={24} md={12} xl={8}>
                    <Input
                        allowClear
                        prefix={<Search />}
                        placeholder="კოდის ან შენიშვნის ძებნა"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </Col>
                <Col xs={24} md={12} xl={6}>
                    <Select
                        allowClear
                        showSearch
                        style={{ width: '100%' }}
                        placeholder="ყველა სია"
                        aria-label="სია"
                        value={query.batch}
                        onChange={(batch) => changeQuery({ batch: batch ?? null })}
                        options={batches.map(({ batch, codes_count }) => ({ value: batch, label: `${batch} (${codes_count})` }))}
                    />
                </Col>
                <Col xs={24} xl={10}>
                    <Space wrap>
                        <Button icon={<FileSpreadsheet />} loading={exporting} disabled={!total} onClick={downloadExcel}>
                            Excel-ში გადმოწერა ({total})
                        </Button>
                        {query.batch && (
                            <Button danger icon={<Trash2 />} onClick={() => deleteAlert(query.batch, deleteBatch)}>სიის წაშლა</Button>
                        )}
                    </Space>
                </Col>
            </Row>
            <Table
                rowKey="id"
                size="middle"
                columns={columns}
                dataSource={rows}
                loading={loading}
                scroll={{ x: 'max-content' }}
                locale={{ emptyText: 'პრომო კოდი ჯერ არ დამატებულა' }}
                pagination={{
                    current: query.page,
                    pageSize: query.pageSize,
                    total,
                    showSizeChanger: true,
                    pageSizeOptions: [20, 50, 100],
                    showTotal: (count) => `სულ: ${count}`,
                    onChange: (page, pageSize) => setQuery((prev) => ({ ...prev, page: pageSize === prev.pageSize ? page : 1, pageSize })),
                }}
            />
            <PromoDrawer
                promo={editing}
                onClose={() => setEditing(null)}
                onSaved={(batch) => {
                    setEditing(null);
                    if (!batch) {
                        loadData();
                        return;
                    }
                    // ახალი სია მაშინვე ჩანს და Excel-შიც ის გადმოიწერება
                    setSearchInput('');
                    changeQuery({ search: '', batch });
                    loadBatches();
                }}
            />
        </PageCard>
    );
};

export default PromoCodes;
