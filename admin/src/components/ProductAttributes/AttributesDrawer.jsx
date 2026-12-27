import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Checkbox, Drawer, Empty, Input, Pagination, Space, Spin, Tag } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import useHttp from '../../store/hooks/http/useHttp.jsx';
import Thumb from '../ui/Thumb';
import NewAttributeDrawer from './NewAttributeDrawer';
import fetchAllPages from './fetchAllPages';

const DEFAULT_PAGE_SIZE = 10;

const matches = (item, search) =>
    [item.name, item.value].some((text) => text && String(text).toLowerCase().includes(search));

/** ოფშენების არჩევის გვერდითა პანელი: ძებნა, მონიშვნა, გვერდები და ახლის დამატება */
export default function AttributesDrawer({ type, selected, onToggle, onClose }) {
    const http = useHttp();
    const requestId = useRef(0);
    // დახურვის ანიმაციის დროს შიგთავსი რომ არ გაქრეს, ბოლო გახსნილი ტიპი გვახსოვს
    const [shownType, setShownType] = useState(null);
    const [itemsByType, setItemsByType] = useState({});
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [addOpen, setAddOpen] = useState(false);

    const load = async (target) => {
        const current = ++requestId.current;
        const isCancelled = () => current !== requestId.current;
        const save = (items) => {
            if (!isCancelled()) setItemsByType((prev) => ({ ...prev, [target.key]: items }));
        };
        setLoading(true);
        setFailed(false);
        try {
            save(await fetchAllPages(http, target.endpoint, { onProgress: save, isCancelled }));
        } catch (error) {
            console.error('Error fetching options:', error);
            if (!isCancelled()) setFailed(true);
        } finally {
            if (!isCancelled()) setLoading(false);
        }
    };

    useEffect(() => {
        if (!type) return;
        setShownType(type);
        setSearch('');
        setPage(1);
        load(type);
    }, [type]);

    useEffect(() => () => { requestId.current += 1; }, []);

    const items = shownType ? itemsByType[shownType.key] ?? [] : [];
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return text ? items.filter((item) => matches(item, text)) : items;
    }, [items, search]);
    const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
    const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const selectedIds = new Set(selected.map((item) => item.id));

    const renderItem = (item) => (
        <li key={item.id}>
            <Checkbox
                className={`pick-item${selectedIds.has(item.id) ? ' is-checked' : ''}`}
                checked={selectedIds.has(item.id)}
                onChange={() => onToggle(item)}
            >
                <span className="pick-content">
                    {shownType.key === 'colors' && <span className="attr-swatch" style={{ background: item.value }} />}
                    {shownType.key === 'materials' && (
                        <span onClick={(e) => e.preventDefault()}>
                            <Thumb path={item.covers?.[0]?.path} alt={item.name} size={44} />
                        </span>
                    )}
                    <span className="attr-text">
                        <strong>{item.name || item.value}</strong>
                        {shownType.showValue && <span className="text-muted">{item.value}</span>}
                    </span>
                    {item.base_price && <Tag color="green">{parseFloat(item.base_price).toFixed(2)} ₾</Tag>}
                </span>
            </Checkbox>
        </li>
    );

    return (
        <Drawer
            open={Boolean(type)}
            placement="right"
            size="min(560px, 100vw)"
            title={shownType?.pickLabel}
            extra={<Tag color="blue">არჩეულია: {selected.length}</Tag>}
            onClose={onClose}
            push={{ distance: 80 }}
            footer={
                <div className="drawer-footer">
                    <Pagination
                        size="small"
                        current={currentPage}
                        pageSize={pageSize}
                        total={filtered.length}
                        pageSizeOptions={[10, 20, 50, 100]}
                        showSizeChanger
                        showTotal={(total) => `სულ: ${total}`}
                        onChange={(nextPage, nextSize) => {
                            setPage(nextSize !== pageSize ? 1 : nextPage);
                            setPageSize(nextSize);
                        }}
                    />
                    <Button type="primary" onClick={onClose}>მზადაა</Button>
                </div>
            }
        >
            <Space.Compact block className="drawer-tools">
                <Input
                    allowClear
                    prefix={<SearchOutlined />}
                    placeholder={shownType?.searchLabel}
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                    }}
                />
                <Button icon={<PlusOutlined />} onClick={() => setAddOpen(true)}>ახლის დამატება</Button>
            </Space.Compact>

            {failed && (
                <Alert
                    type="error"
                    showIcon
                    style={{ marginBottom: 12 }}
                    title="სია სრულად ვერ ჩაიტვირთა"
                    action={<Button size="small" onClick={() => load(shownType)}>თავიდან ცდა</Button>}
                />
            )}

            <Spin spinning={loading && !items.length}>
                {visible.length > 0 && <ul className="pick-list">{visible.map(renderItem)}</ul>}
                {!visible.length && !loading && !failed && (
                    <Empty description={search ? 'ძებნის შედეგები ვერ მოიძებნა' : 'ჯერ არაფერია დამატებული'} />
                )}
                {!visible.length && loading && <div className="center-box" />}
            </Spin>
            {loading && items.length > 0 && <div className="pick-loading"><Spin size="small" /> დანარჩენი იტვირთება...</div>}

            {shownType && (
                <NewAttributeDrawer
                    type={shownType}
                    open={addOpen && Boolean(type)}
                    onClose={() => setAddOpen(false)}
                    onCreated={() => load(shownType)}
                />
            )}
        </Drawer>
    );
}
