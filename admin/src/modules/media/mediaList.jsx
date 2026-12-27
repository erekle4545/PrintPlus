import { useContext, useEffect, useRef, useState } from 'react';
import { Button, Card, Checkbox, Col, DatePicker, Empty, Input, Pagination, Row, Select, Space, Spin, Tag, Tooltip } from 'antd';
import { ClearOutlined, DeleteOutlined, EyeOutlined, LinkOutlined, SearchOutlined, UserOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import useHttp from "../../store/hooks/http/useHttp";
import UploadFiles from "./uploadFiles";
import { Context } from "../../store/context/context";
import { deleteAlert, requestErrorAlert } from "../../store/hooks/global/useAlert";
import toast from "../../components/ui/feedback";
import { FileEndpoint } from "@/common/envExtetions.js";

const DEFAULT_FILTERS = { searchName: '', searchUser: '', dateFrom: '', dateTo: '', sortBy: 'newest', extensions: [] };

const extensionFilters = [
    { key: 'image', label: 'სურათები' },
    { key: 'video', label: 'ვიდეო' },
    { key: 'docs', label: 'დოკუმენტები' },
];

const sortOptions = [
    { value: 'newest', label: 'უახლესი' },
    { value: 'oldest', label: 'უძველესი' },
    { value: 'name_asc', label: 'სახელი (ა-ჰ)' },
    { value: 'name_desc', label: 'სახელი (ჰ-ა)' },
];

const videoExts = ['mp4', 'webm', 'avi', 'mov'];
const docExts = ['pdf', 'doc', 'docx', 'xlsx', 'xls', 'csv'];

const getFilePreview = (item) => {
    const ext = item.extension?.toLowerCase();
    if (videoExts.includes(ext)) return '/img/media/video_prev.png';
    if (docExts.includes(ext)) return '/img/media/doc.jpg';
    return FileEndpoint + '/' + item.output_path;
};

const formatDate = (value) => (value ? dayjs(value).format('DD.MM.YYYY') : '');

const MediaList = ({ isModal = false }) => {
    const { state, dispatch } = useContext(Context);
    const http = useHttp();
    const requestId = useRef(0);
    const [files, setFiles] = useState([]);
    const [check, setCheck] = useState([]);
    const [deleteStatus, setDeleteStatus] = useState(0);
    const [pagination, setPagination] = useState({});
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState({ searchName: '', searchUser: '' });
    const [query, setQuery] = useState({ page: 1, ...DEFAULT_FILTERS });

    const getFiles = () => {
        const current = ++requestId.current;
        setLoading(true);
        http.get(`files?page=${query.page}`, {
            params: {
                extensions: query.extensions,
                search_name: query.searchName || undefined,
                search_user: query.searchUser || undefined,
                date_from: query.dateFrom || undefined,
                date_to: query.dateTo || undefined,
                sort_by: query.sortBy,
            }
        }).then((response) => {
            if (current !== requestId.current || response.status !== 200) return;
            const { data, meta } = response.data;
            if (!data.length && query.page > 1 && meta?.last_page < query.page) {
                setQuery((prev) => ({ ...prev, page: Math.max(meta.last_page, 1) }));
                return;
            }
            setFiles(data);
            setPagination(meta ?? {});
        }).catch((err) => {
            console.error(err);
        }).finally(() => {
            if (current === requestId.current) setLoading(false);
        });
    };

    const updateCheck = (updated) => {
        setCheck(updated);
        dispatch({ type: 'CART', payload: updated });
    };

    const deleteRows = async (ids) => {
        const list = Array.isArray(ids) ? ids : [ids];
        try {
            for (const id of list) {
                await http.delete('image/' + id);
            }
        } catch (err) {
            requestErrorAlert(err);
        } finally {
            setDeleteStatus((prev) => prev + 1);
        }
    };

    const toggleFile = (id, checked) => {
        const value = String(id);
        if (checked) {
            updateCheck([...check, value]);
            toast.success('ფაილი მონიშნულია', { key: 'media-check' });
        } else {
            updateCheck(check.filter((item) => item !== value));
            toast.info('ფაილი ამოღებულია', { key: 'media-check' });
        }
    };

    // ფილტრის ცვლილებისას სია პირველი გვერდიდან იწყება
    const changeQuery = (changes) => setQuery((prev) => ({ ...prev, page: 1, ...changes }));

    const toggleExtension = (ext, checked) => changeQuery({
        extensions: checked ? [...query.extensions, ext] : query.extensions.filter((item) => item !== ext),
    });

    const clearFilters = () => {
        setSearch({ searchName: '', searchUser: '' });
        changeQuery(DEFAULT_FILTERS);
    };

    const hasActiveFilters = search.searchName || search.searchUser || query.dateFrom || query.dateTo
        || query.sortBy !== 'newest' || query.extensions.length > 0;

    useEffect(() => {
        if (search.searchName === query.searchName && search.searchUser === query.searchUser) return undefined;
        const timer = setTimeout(() => changeQuery(search), 400);
        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        getFiles();
        updateCheck([]);
    }, [state.upload_status, deleteStatus, query]);

    const filters = (
        <div className="media-filters">
            <Row gutter={[10, 10]}>
                <Col xs={24} sm={12} lg={5}>
                    <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="ფაილის სახელი..."
                        value={search.searchName}
                        onChange={(e) => setSearch((prev) => ({ ...prev, searchName: e.target.value }))}
                    />
                </Col>
                <Col xs={24} sm={12} lg={5}>
                    <Input
                        allowClear
                        prefix={<UserOutlined />}
                        placeholder="მომხმარებლის სახელი..."
                        value={search.searchUser}
                        onChange={(e) => setSearch((prev) => ({ ...prev, searchUser: e.target.value }))}
                    />
                </Col>
                <Col xs={12} lg={4}>
                    <DatePicker
                        style={{ width: '100%' }}
                        placeholder="თარიღიდან"
                        format="DD/MM/YYYY"
                        value={query.dateFrom ? dayjs(query.dateFrom) : null}
                        onChange={(value) => changeQuery({ dateFrom: value ? value.format('YYYY-MM-DD') : '' })}
                    />
                </Col>
                <Col xs={12} lg={4}>
                    <DatePicker
                        style={{ width: '100%' }}
                        placeholder="თარიღამდე"
                        format="DD/MM/YYYY"
                        value={query.dateTo ? dayjs(query.dateTo) : null}
                        onChange={(value) => changeQuery({ dateTo: value ? value.format('YYYY-MM-DD') : '' })}
                    />
                </Col>
                <Col xs={24} sm={12} lg={4}>
                    <Select
                        style={{ width: '100%' }}
                        aria-label="სორტირება"
                        value={query.sortBy}
                        options={sortOptions}
                        onChange={(value) => changeQuery({ sortBy: value })}
                    />
                </Col>
                <Col xs={24} sm={12} lg={2}>
                    <Tooltip title="ფილტრების გასუფთავება">
                        <Button
                            block
                            icon={<ClearOutlined />}
                            aria-label="ფილტრების გასუფთავება"
                            disabled={!hasActiveFilters}
                            onClick={clearFilters}
                        />
                    </Tooltip>
                </Col>
            </Row>
            <div className="media-tools">
                <Space size={6} wrap>
                    {extensionFilters.map((ext) => (
                        <Tag.CheckableTag
                            key={ext.key}
                            className="media-ext-tag"
                            checked={query.extensions.includes(ext.key)}
                            onChange={(checked) => toggleExtension(ext.key, checked)}
                        >
                            {ext.label}
                        </Tag.CheckableTag>
                    ))}
                </Space>
                {check.length > 0 && (
                    <Button danger icon={<DeleteOutlined />} onClick={() => deleteAlert(check, deleteRows)}>
                        წაშლა ({check.length})
                    </Button>
                )}
            </div>
        </div>
    );

    const list = (
        <Spin spinning={loading}>
            {!files.length ? (
                <Empty className="center-box" description={loading ? 'იტვირთება...' : 'ფაილები ვერ მოიძებნა'} />
            ) : (
                <div className="media-grid">
                    {files.map((item) => {
                        const checked = check.includes(String(item.id));
                        return (
                            <div key={item.id} className={`media-item${checked ? ' is-checked' : ''}`}>
                                <label className="media-preview">
                                    <Checkbox
                                        checked={checked}
                                        aria-label={item.name}
                                        onChange={(e) => toggleFile(item.id, e.target.checked)}
                                    />
                                    <span className="media-ext">{item.extension}</span>
                                    <img src={getFilePreview(item)} alt={item.name} loading="lazy" />
                                </label>
                                <div className="media-info">
                                    <div className="media-name" title={item.name}>{item.name}</div>
                                    {item.user && (
                                        <div className="media-meta" title={item.user.name}><UserOutlined /> {item.user.name}</div>
                                    )}
                                    <div className="media-meta">{formatDate(item.created_at)}</div>
                                    <div className="media-actions">
                                        <Tooltip title="ნახვა">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<EyeOutlined />}
                                                aria-label="ნახვა"
                                                onClick={() => window.open(FileEndpoint + '/' + item.output_path, '_blank')}
                                            />
                                        </Tooltip>
                                        <Tooltip title="ლინკის კოპირება">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<LinkOutlined />}
                                                aria-label="ლინკის კოპირება"
                                                onClick={() => {
                                                    navigator.clipboard?.writeText(FileEndpoint + '/' + item.output_path)
                                                        .then(() => toast.success('ლინკი დაკოპირებულია'))
                                                        .catch(() => toast.error('ლინკის კოპირება ვერ მოხერხდა'));
                                                }}
                                            />
                                        </Tooltip>
                                        <Tooltip title="წაშლა">
                                            <Button
                                                type="text"
                                                danger
                                                size="small"
                                                icon={<DeleteOutlined />}
                                                aria-label="წაშლა"
                                                onClick={() => deleteAlert(item.id, deleteRows)}
                                            />
                                        </Tooltip>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </Spin>
    );

    const pages = (pagination.total ?? 0) > 0 && (
        <Pagination
            className="media-pagination"
            current={query.page}
            pageSize={pagination.per_page || 24}
            total={pagination.total}
            showSizeChanger={false}
            showTotal={(total) => `სულ: ${total} ფაილი`}
            onChange={(page) => setQuery((prev) => ({ ...prev, page }))}
        />
    );

    if (isModal) {
        return (
            <div className="media-modal">
                <div className="media-modal-upload"><UploadFiles request={http} /></div>
                {filters}
                <div className="media-modal-list">{list}</div>
                {pages}
            </div>
        );
    }

    return (
        <Card title="მედია მენეჯერი" extra={<UploadFiles request={http} />}>
            {filters}
            {list}
            {pages}
        </Card>
    );
};

export default MediaList;
