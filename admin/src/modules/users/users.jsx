import React, { useContext, useEffect, useRef, useState } from "react";
import { Avatar, Button, Col, Input, Row, Select, Table, Tag } from "antd";
import { BrushCleaning, Search, Trash2 } from "lucide-react";
import { translate } from "../../store/hooks/useMix";
import { Context } from "../../store/context/context";
import useHttp from "../../store/hooks/http/useHttp";
import { deleteAlert, requestErrorAlert } from "../../store/hooks/global/useAlert";
import useUrlParam from "../../store/hooks/global/useUrlParam";
import PageCard from "../../components/ui/PageCard";

const Users = () => {
    const { state } = useContext(Context);
    const http = useHttp();
    const requestId = useRef(0);
    const [data, setData] = useState([]);
    const [pagination, setPagination] = useState({});
    const [statuses, setStatuses] = useState({});
    const [loading, setLoading] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [query, setQuery] = useState({ page: 1, keyword: '', status: null });

    const languageId = state.form_active_lang.activeLangId;

    const getData = () => {
        const current = ++requestId.current;
        setLoading(true);
        http.get(`users?page=${query.page}`, {
            params: {
                language_id: languageId,
                keyword: query.keyword || null,
                status: query.status,
            }
        }).then((response) => {
            if (current === requestId.current && response.status === 200) {
                setData(response.data.data);
                setPagination(response.data.meta ?? response.data);
            }
        }).catch((err) => {
            console.error(err);
        }).finally(() => {
            if (current === requestId.current) setLoading(false);
        });
    };

    const getOptions = () => {
        http.get('options/users').then((response) => {
            if (response.status === 200) {
                setStatuses(response.data.data.statuses ?? {});
            }
        }).catch(requestErrorAlert);
    };

    const deleteRow = (id) => http.delete('user/delete/' + id).then((response) => {
        if (response.status === 200) {
            setData((prev) => prev.filter((e) => e.id !== id));
        }
    }).catch(requestErrorAlert);

    const changeQuery = (changes) => setQuery((prev) => ({ ...prev, page: 1, ...changes }));

    const clear = () => {
        setSearchInput('');
        changeQuery({ keyword: '', status: null });
    };

    useUrlParam('search', (keyword) => {
        setSearchInput(keyword);
        changeQuery({ keyword, status: null });
    });

    useEffect(() => {
        if (searchInput === query.keyword) return undefined;
        const timer = setTimeout(() => changeQuery({ keyword: searchInput }), 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        getData();
    }, [languageId, query]);

    useEffect(() => {
        getOptions();
    }, []);

    const columns = [
        { title: '# ID', dataIndex: 'id', width: 80, align: 'center' },
        { title: 'ფოტო', width: 80, render: () => <Avatar size={40} src="/img/avatars/avatar.png" alt="user" /> },
        { title: 'სახელი', dataIndex: 'name', render: (name) => <strong>{name}</strong> },
        { title: 'ტელეფონი', dataIndex: 'phone' },
        { title: 'ელ-ფოსტა', dataIndex: 'email' },
        { title: 'როლი', render: (_, item) => item.roles?.[0]?.name && <Tag color="blue">{item.roles[0].name}</Tag> },
        { title: 'შეკვეთები', dataIndex: 'orders_count', align: 'center' },
        { title: 'დამატების დრო', dataIndex: 'created_at', render: (value) => (value ? new Date(value).toDateString() : '') },
        {
            title: '',
            key: 'actions',
            fixed: 'right',
            align: 'right',
            width: 70,
            render: (_, item) => (
                <Button
                    danger
                    icon={<Trash2 />}
                    aria-label="წაშლა"
                    disabled={item.id === 1}
                    onClick={() => deleteAlert(item.id, deleteRow)}
                />
            ),
        },
    ];

    return (
        <PageCard title={translate('users', state.lang.code)}>
            <Row gutter={[12, 12]} className="filter-row">
                <Col xs={24} lg={14}>
                    <Input
                        allowClear
                        prefix={<Search />}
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
                            { value: statuses.active ?? 1, label: 'Active' },
                            { value: statuses.inactive ?? 2, label: 'Inactive' },
                        ]}
                    />
                </Col>
                <Col xs={24} sm={12} lg={5}>
                    <Button block icon={<BrushCleaning />} onClick={clear}>გასუფთავება</Button>
                </Col>
            </Row>
            <Table
                rowKey="id"
                size="middle"
                columns={columns}
                dataSource={data}
                loading={loading}
                scroll={{ x: 'max-content' }}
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

export default Users;
