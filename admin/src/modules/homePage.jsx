import React, { useContext, useEffect, useState } from "react";
import { Col, Row, Typography } from "antd";
import { FileTextOutlined, FolderOpenOutlined, PictureOutlined, TeamOutlined } from "@ant-design/icons";
import { Context } from "../store/context/context";
import useHttp from "../store/hooks/http/useHttp";
import dashboardLang from "../language/langs/dashboardLang.json";
import StatCard from "../components/ui/StatCard";
import OrderDashboardStats from "./home/Orderdashboardstats.jsx";

const HomePage = () => {
    const { state } = useContext(Context);
    const http = useHttp();
    const [data, setData] = useState({});
    const [loading, setLoading] = useState(false);

    const translate = (key) =>
        dashboardLang[key]?.[state.lang.code] ?? dashboardLang[key]?.[localStorage.getItem('lang')] ?? key;

    const getData = () => {
        setLoading(true);
        http.get('dashboard').then((response) => {
            if (response.status === 200) {
                setData(response.data);
            }
        }).catch((err) => {
            console.error(err);
        }).finally(() => {
            setLoading(false);
        });
    };

    useEffect(() => {
        getData();
    }, []);

    const dashboardCards = [
        { title: 'გვერდები', value: data.pages, icon: <FileTextOutlined />, color: '#2f6fed' },
        { title: 'მომხმარებლები', value: data.users, icon: <TeamOutlined />, color: '#28a745' },
        { title: 'კატეგორიები', value: data.categories, icon: <FolderOpenOutlined />, color: '#fd7e14' },
        { title: 'ფაილები', value: data.files, icon: <PictureOutlined />, color: '#6f42c1' },
    ];

    return (
        <>
            <div className="page-head">
                <Typography.Title level={3} className="title_font">
                    {translate('welcome')} {state.user.name}!
                </Typography.Title>
                <Typography.Text type="secondary">{translate('seeStatistics')}</Typography.Text>
            </div>

            <OrderDashboardStats />

            <Row gutter={[16, 16]}>
                {dashboardCards.map((card) => (
                    <Col key={card.title} xs={24} sm={12} xl={6}>
                        <StatCard {...card} loading={loading} />
                    </Col>
                ))}
            </Row>
        </>
    );
};

export default HomePage;
