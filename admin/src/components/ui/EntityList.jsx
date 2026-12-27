import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Col, Input, Row, Select, Space, Table, Tooltip } from 'antd';
import { ClearOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined, TranslationOutlined } from '@ant-design/icons';
import { Context } from '../../store/context/context';
import useHttp from '../../store/hooks/http/useHttp';
import { deleteAlert, requestErrorAlert } from '../../store/hooks/global/useAlert';
import LangFlag from './LangFlag';
import PageCard from './PageCard';
import Thumb from './Thumb';

const NOT_TRANSLATED = 'მონიშნულ ენაზე არ არის ნათარგმნი';

/**
 * საერთო სია: ფილტრები, ცხრილი, გვერდები, წაშლა (ერთეულად და მონიშნულების)
 *
 * resource     – API რესურსი და რედაქტირების მისამართი (მაგ. 'product')
 * optionsKey   – options/<resource> პასუხში ფილტრის სიის გასაღები
 * filterParam  – ფილტრის query პარამეტრი
 * optionLabel  – ფილტრის ელემენტის სახელი
 * columns      – (options) => დამატებითი სვეტები სახელის შემდეგ
 */
const EntityList = ({
    resource,
    title,
    createLink,
    nameKey = 'title',
    filterLabel,
    filterParam,
    optionsKey,
    optionLabel,
    columns: extraColumns,
}) => {
    const { state } = useContext(Context);
    const http = useHttp();
    const navigate = useNavigate();
    const requestId = useRef(0);

    const [data, setData] = useState([]);
    const [pagination, setPagination] = useState({});
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState([]);
    const [searchInput, setSearchInput] = useState('');
    const [query, setQuery] = useState({ page: 1, keyword: '', status: null, filter: null });
    const [options, setOptions] = useState({ statuses: {}, items: [] });

    const languageId = state.form_active_lang.activeLangId;

    const getData = () => {
        const current = ++requestId.current;
        setLoading(true);
        http.get(`${resource}?page=${query.page}`, {
            params: {
                language_id: languageId,
                keyword: query.keyword,
                status: query.status,
                ...(filterParam ? { [filterParam]: query.filter } : {}),
            },
        }).then((response) => {
            // ძველი მოთხოვნის დაგვიანებულმა პასუხმა ახალი არ უნდა გადაფაროს
            if (current !== requestId.current || response.status !== 200) return;
            const rows = response.data.data ?? [];
            const info = response.data.meta ?? response.data;
            if (!rows.length && query.page > 1 && info.last_page < query.page) {
                setQuery((prev) => ({ ...prev, page: Math.max(info.last_page, 1) }));
                return;
            }
            setData(rows);
            setPagination(info);
        }).catch((err) => {
            if (current === requestId.current) requestErrorAlert(err);
        }).finally(() => {
            if (current === requestId.current) setLoading(false);
        });
    };

    const getOptions = () => {
        http.get(`options/${resource}`).then((response) => {
            if (response.status === 200) {
                const result = response.data.data;
                setOptions({
                    statuses: result.statuses ?? {},
                    items: (optionsKey && result[optionsKey]) || [],
                });
            }
        }).catch(requestErrorAlert);
    };

    const deleteRows = async (ids) => {
        const list = Array.isArray(ids) ? ids : [ids];
        try {
            for (const id of list) {
                await http.delete(`${resource}/delete/${id}`);
                setData((prev) => prev.filter((item) => item.id !== id));
                setSelected((prev) => prev.filter((item) => item !== id));
            }
        } catch (err) {
            requestErrorAlert(err);
        } finally {
            getData();
        }
    };

    // ფილტრის ცვლილებისას სია პირველი გვერდიდან იწყება
    const changeQuery = (changes) => setQuery((prev) => ({ ...prev, page: 1, ...changes }));

    const clear = () => {
        setSearchInput('');
        changeQuery({ keyword: '', status: null, filter: null });
    };

    useEffect(() => {
        if (searchInput === query.keyword) return undefined;
        const timer = setTimeout(() => changeQuery({ keyword: searchInput }), 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        setSelected([]);
        getData();
    }, [languageId, query]);

    useEffect(() => {
        getOptions();
    }, []);

    const columns = [
        { title: '# ID', dataIndex: 'id', width: 80, align: 'center' },
        {
            title: 'ფოტო',
            width: 90,
            render: (_, item) => <Thumb path={item.info?.covers?.[0]?.output_path} alt={item.info?.[nameKey]} />,
        },
        {
            title: 'სახელი',
            render: (_, item) => (item.info
                ? <strong>{item.info[nameKey]}</strong>
                : <span className="text-muted">{NOT_TRANSLATED}</span>),
        },
        ...(extraColumns ? extraColumns(options.items) : []),
        {
            title: 'ენა',
            width: 140,
            render: () => (
                <Space size={6}>
                    <LangFlag code={state.form_active_lang.code} />
                    {state.form_active_lang.label}
                </Space>
            ),
        },
        {
            title: 'დამატების დრო',
            dataIndex: 'created_at',
            width: 160,
            render: (value) => (value ? new Date(value).toDateString() : ''),
        },
        {
            title: '',
            key: 'actions',
            fixed: 'right',
            width: 150,
            align: 'right',
            render: (_, item) => (
                <Space>
                    <Tooltip title={item.info ? 'რედაქტირება' : 'თარგმნა'}>
                        <Link to={`/${resource}/edit/${item.id}`}>
                            <Button
                                type={item.info ? 'default' : 'primary'}
                                icon={item.info ? <EditOutlined /> : <TranslationOutlined />}
                                aria-label={item.info ? 'რედაქტირება' : 'თარგმნა'}
                                tabIndex={-1}
                            />
                        </Link>
                    </Tooltip>
                    <Tooltip title="წაშლა">
                        <Button
                            danger
                            icon={<DeleteOutlined />}
                            aria-label="წაშლა"
                            onClick={() => deleteAlert(item.id, deleteRows)}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    return (
        <PageCard
            title={title}
            before={
                <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/' + createLink)}>
                    დამატება
                </Button>
            }
        >
            <Row gutter={[12, 12]} className="filter-row">
                {filterParam && (
                    <Col xs={24} sm={12} lg={6}>
                        <Select
                            allowClear
                            showSearch={{ optionFilterProp: 'label' }}
                            style={{ width: '100%' }}
                            placeholder={filterLabel}
                            aria-label={filterLabel}
                            value={query.filter}
                            onChange={(value) => changeQuery({ filter: value ?? null })}
                            options={options.items.map((item) => ({ value: item.id, label: optionLabel(item) }))}
                        />
                    </Col>
                )}
                <Col xs={24} sm={12} lg={filterParam ? 9 : 14}>
                    <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="ძებნა"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </Col>
                <Col xs={24} sm={12} lg={5}>
                    <Select
                        allowClear
                        style={{ width: '100%' }}
                        placeholder="სტატუსი"
                        aria-label="სტატუსი"
                        value={query.status}
                        onChange={(value) => changeQuery({ status: value ?? null })}
                        options={[
                            { value: options.statuses.active ?? 1, label: 'Active' },
                            { value: options.statuses.inactive ?? 2, label: 'Inactive' },
                        ]}
                    />
                </Col>
                <Col xs={24} sm={12} lg={filterParam ? 4 : 5}>
                    <Button block icon={<ClearOutlined />} onClick={clear}>გასუფთავება</Button>
                </Col>
            </Row>

            {selected.length > 0 && (
                <Button
                    danger
                    icon={<DeleteOutlined />}
                    className="bulk-delete"
                    onClick={() => deleteAlert(selected, deleteRows)}
                >
                    მონიშნულის წაშლა ({selected.length})
                </Button>
            )}

            <Table
                rowKey="id"
                size="middle"
                columns={columns}
                dataSource={data}
                loading={loading}
                scroll={{ x: 'max-content' }}
                rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
                locale={{ emptyText: 'ჩანაწერები არ არის...' }}
                pagination={{
                    current: query.page,
                    pageSize: pagination.per_page || 10,
                    total: pagination.total || 0,
                    showSizeChanger: false,
                    showTotal: (total) => `სულ: ${total}`,
                    onChange: (page) => setQuery((prev) => ({ ...prev, page })),
                }}
            />
        </PageCard>
    );
};

export default EntityList;
