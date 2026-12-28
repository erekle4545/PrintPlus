import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Dropdown, Input, Layout, Space } from "antd";
import { LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined, SearchOutlined, SettingOutlined, ToolOutlined, UserOutlined } from "@ant-design/icons";
import { Context } from "../../store/context/context";
import useHttp from "../../store/hooks/http/useHttp";
import topNavLangData from '../../language/langs/topNavLang.json';
import LangFlag from "../ui/LangFlag";
import { RouteLinks } from "../../store/hooks/useRouteLinks";

const defaultLang = 'GE';

const listLang = [
    { id: 1, code: "GE", name: "ქართული" },
    { id: 2, code: "US", name: "English" },
    { id: 3, code: "RU", name: "Русский" },
];

const TopNav = () => {
    const navigate = useNavigate();
    const { state, dispatch } = useContext(Context);
    const http = useHttp();
    const [formLang, setFormLang] = useState({
        activeLang: 1,
        code: defaultLang
    });
    const toggled = state.menu_box === 'toggled';

    const logout = () => {
        http.post('logout').then((response) => {
            if (response.status === 200) {
                dispatch({ type: 'AUTH', payload: false });
                localStorage.removeItem('token');
                return navigate('/login');
            }
        }).catch((err) => {
            console.error(err);
        });
    };

    const switchLang = (id, code) => {
        dispatch({ type: 'LANG', payload: { activeLang: id, code: code } });
        setFormLang({ activeLang: id, code: code });
        localStorage.setItem('lang', code);
    };

    const translate = (translateName) => topNavLangData[translateName][state.lang.code]
        || topNavLangData[translateName][localStorage.getItem('lang')]
        || topNavLangData[translateName][defaultLang];

    useEffect(() => {
        const code = localStorage.getItem('lang') || defaultLang;
        dispatch({ type: 'LANG', payload: { activeLang: null, code } });
        setFormLang({ activeLang: null, code });
        localStorage.setItem('lang', code);
    }, []);

    const langMenu = {
        selectedKeys: [formLang.code],
        items: listLang.map((item) => ({
            key: item.code,
            icon: <LangFlag code={item.code} />,
            label: item.name,
            onClick: () => switchLang(item.id, item.code),
        })),
    };

    const settingsMenu = {
        items: [
            { key: 'profile', icon: <UserOutlined />, label: 'პროფილი', onClick: () => navigate(`/${RouteLinks.profile}`) },
            { key: 'settings', icon: <ToolOutlined />, label: 'პარამეტრები', onClick: () => navigate(`/${RouteLinks.editSettings}`) },
            { type: 'divider' },
            { key: 'logout', icon: <LogoutOutlined />, label: 'გასვლა', danger: true, onClick: logout },
        ],
    };

    return (
        <Layout.Header className="app-header">
            <Space size={12}>
                <Button
                    type="text"
                    icon={toggled ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                    aria-label="მენიუ"
                    onClick={() => dispatch({ type: 'MENU_BOX', payload: toggled ? '' : 'toggled' })}
                />
                <Input className="header-search" prefix={<SearchOutlined />} placeholder={translate('search')} />
            </Space>
            <Space size={4}>
                <Dropdown menu={langMenu} trigger={['click']} placement="bottomRight">
                    <Button type="text" aria-label="ინტერფეისის ენა" icon={<LangFlag code={formLang.code} />}>
                        {formLang.code}
                    </Button>
                </Dropdown>
                <Dropdown menu={settingsMenu} trigger={['click']} placement="bottomRight">
                    <Button type="text" aria-label="ანგარიში" icon={<SettingOutlined />} />
                </Dropdown>
            </Space>
        </Layout.Header>
    );
};

export default TopNav;
