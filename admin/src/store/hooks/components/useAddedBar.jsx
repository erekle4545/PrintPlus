import React, { useContext, useEffect, useState } from 'react';
import { Link, useParams } from "react-router-dom";
import { Button, Card, Empty, Spin, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { deleteAlert, requestErrorAlert } from "../global/useAlert";
import useHttp from "../http/useHttp";
import { Context } from "../../context/context";

const UseAddedBar = ({ name, getUrl, deleteUrl }) => {
    const params = useParams();
    const http = useHttp();
    const { state } = useContext(Context);
    const [loadingBar, setLoadingBar] = useState(false);
    const [pageBarData, setPageBarData] = useState([]);

    const getDataPageBar = () => {
        setLoadingBar(true);
        http.get(getUrl + '/', {
            params: {
                language_id: state.form_active_lang.activeLangId ? state.form_active_lang.activeLangId : 1
            }
        }).then((response) => {
            if (response.status === 200) {
                setPageBarData(response.data.data ?? []);
            }
        }).catch((err) => {
            console.error(err);
        }).finally(() => {
            setLoadingBar(false);
        });
    };

    const deletePage = (id) => http.delete(deleteUrl + '/' + id).then((response) => {
        if (response.status === 200) {
            setPageBarData((prev) => prev.filter((e) => e.id !== id));
        }
    }).catch(requestErrorAlert);

    useEffect(() => {
        getDataPageBar();
    }, [state.form_active_lang, params.id]);

    const renderItem = (item) => {
        const editing = String(params.id) === String(item.info ? item.info[name + '_id'] ?? item.id : item.id);

        return (
            <li key={item.id} className="side-list-item">
                <div className="side-list-text">
                    <Typography.Text strong ellipsis={{ tooltip: true }}>
                        {item.info ? item.info.title ?? item.info.name : 'არ არის ნათარგმნი'}
                    </Typography.Text>
                    {editing
                        ? <Typography.Text type="success">რედაქტირების პროცესში</Typography.Text>
                        : (
                            <Typography.Text type="secondary">
                                {item.info
                                    ? new Date(item.info.created_at).toDateString()
                                    : `არჩეული ენა: ${state.form_active_lang.code ?? ''}`}
                            </Typography.Text>
                        )}
                </div>
                {!editing && (
                    <Link to={`/${name}/edit/` + item.id}>
                        <Button
                            size="small"
                            tabIndex={-1}
                            icon={item.info ? <EditOutlined /> : <PlusOutlined />}
                            aria-label={item.info ? 'რედაქტირება' : 'თარგმნა'}
                        />
                    </Link>
                )}
                <Button
                    size="small"
                    danger
                    disabled={editing}
                    icon={<DeleteOutlined />}
                    aria-label="წაშლა"
                    onClick={() => deleteAlert(item.id, deletePage)}
                />
            </li>
        );
    };

    return (
        <Card size="small" title="ბოლოს დამატებული">
            {loadingBar && <div className="center-box"><Spin /></div>}
            {!loadingBar && !pageBarData.length && (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="სია ცარიელია" />
            )}
            {!loadingBar && pageBarData.length > 0 && (
                <ul className="side-list">{pageBarData.map(renderItem)}</ul>
            )}
        </Card>
    );
};

export default UseAddedBar;
