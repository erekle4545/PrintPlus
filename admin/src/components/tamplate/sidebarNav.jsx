import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Avatar, Button, Drawer, Grid, Layout, Menu } from "antd";
import {
    AppstoreOutlined,
    BarsOutlined,
    BookOutlined,
    CloseOutlined,
    EnvironmentOutlined,
    FileTextOutlined,
    FolderOpenOutlined,
    GlobalOutlined,
    HomeOutlined,
    LayoutOutlined,
    OrderedListOutlined,
    ShoppingCartOutlined,
    TagsOutlined,
    UserOutlined,
} from "@ant-design/icons";
import Draggable from 'react-draggable';
import { Context } from "../../store/context/context";
import LangData from "../../language/langs/nuvLang.json";
import useHttp from "../../store/hooks/http/useHttp";
import { RouteLinks } from "../../store/hooks/useRouteLinks";
import { SIDER_BG } from "../ui/AntdProvider";
import Logo from '@/assets/img/logo.png';

// რედაქტირების გვერდი მენიუში შესაბამის სიას მონიშნავს
const editParents = {
    page: RouteLinks.pages,
    category: RouteLinks.categories,
    product: RouteLinks.products,
    slider: RouteLinks.sliders,
    post: RouteLinks.posts,
    service: RouteLinks.services,
    gallery: RouteLinks.gallery,
    menu: 'menu',
};

const activeKey = (pathname) => {
    const path = pathname.replace(/^\/+|\/+$/g, '');
    if (!path || path.startsWith('dashboard')) return 'dashboard';
    const [resource, action] = path.split('/');
    if (action === 'edit' && editParents[resource]) return editParents[resource];
    return path;
};

const NoteCard = ({ note, onClose }) => {
    const nodeRef = useRef(null);
    return (
        <Draggable nodeRef={nodeRef} cancel=".note-close">
            <div ref={nodeRef} className="note-card" style={{ backgroundColor: note.color || '#6610f2' }}>
                <Button
                    type="text"
                    size="small"
                    className="note-close"
                    icon={<CloseOutlined />}
                    aria-label="დახურვა"
                    onClick={onClose}
                />
                <p>{note.text}</p>
                <p>{note.date}</p>
            </div>
        </Draggable>
    );
};

const SidebarNav = () => {
    const http = useHttp();
    const location = useLocation();
    const { state, dispatch } = useContext(Context);
    const screens = Grid.useBreakpoint();
    const isMobile = screens.lg === false;
    const toggled = state.menu_box === 'toggled';
    const selected = activeKey(location.pathname);
    const [openKeys, setOpenKeys] = useState([]);

    const translate = (translateName) => {
        if (!LangData[translateName]) {
            return translateName;
        }

        const currentLang = state.lang.code;
        const storedLang = localStorage.getItem('lang');

        return (
            LangData[translateName][currentLang] ||
            LangData[translateName][storedLang] ||
            translateName
        );
    };

    const getUser = () => {
        http.get('user').then((response) => {
            if (response.status === 200) {
                dispatch({ type: 'USER', payload: response.data });
            }
        }).catch((err) => {
            console.error(err);
        });
    };

    const recordCardDelete = (text) => {
        dispatch({ type: 'NOTIFY', payload: state.notify.filter((e) => e.text !== text) });
    };

    const link = (key, label, icon) => ({
        key,
        icon,
        label: <Link to={`/${key}`}>{label}</Link>,
    });

    const items = [
        {
            key: 'section-home',
            type: 'group',
            label: translate('home'),
            children: [
                link('dashboard', translate('dashboard'), <HomeOutlined />),
                link('menu', translate('menu'), <BarsOutlined />),
                {
                    key: 'group-page',
                    icon: <FileTextOutlined />,
                    label: translate('page'),
                    children: [
                        link(RouteLinks.createPage, translate('add')),
                        link(RouteLinks.pages, translate('all')),
                    ],
                },
                link('orders', translate('orders'), <ShoppingCartOutlined />),
                {
                    key: 'group-category',
                    icon: <AppstoreOutlined />,
                    label: 'კატეგორიები',
                    children: [
                        link(RouteLinks.createCategory, translate('add')),
                        link(RouteLinks.categories, translate('all')),
                    ],
                },
                {
                    key: 'group-product',
                    icon: <TagsOutlined />,
                    label: translate('products'),
                    children: [
                        link(RouteLinks.createProduct, translate('add')),
                        link(RouteLinks.products, translate('all')),
                    ],
                },
                {
                    key: 'group-options',
                    icon: <OrderedListOutlined />,
                    label: translate('options'),
                    children: [
                        link(RouteLinks.colors, translate('colors')),
                        link(RouteLinks.sizes, translate('sizes')),
                        link(RouteLinks.materials, translate('materials')),
                        link(RouteLinks.extras, translate('extras')),
                        link(RouteLinks.printType, translate('printType')),
                    ],
                },
                {
                    key: 'group-content',
                    icon: <LayoutOutlined />,
                    label: translate('content'),
                    children: [
                        link(RouteLinks.sliders, translate('slider')),
                        link(RouteLinks.posts, translate('article')),
                        link(RouteLinks.services, translate('services')),
                        link(RouteLinks.gallery, translate('gallery')),
                    ],
                },
                link('media-files', translate('media'), <FolderOpenOutlined />),
                {
                    key: 'group-users',
                    icon: <UserOutlined />,
                    label: translate('users'),
                    children: [link(RouteLinks.users, translate('all'))],
                },
                link(RouteLinks.editSettings, translate('contact'), <EnvironmentOutlined />),
            ],
        },
        {
            key: 'section-settings',
            type: 'group',
            label: translate('settings_attachment'),
            children: [
                link(RouteLinks.lang, translate('language'), <GlobalOutlined />),
                link(RouteLinks.dictionary, translate('dictionary'), <BookOutlined />),
            ],
        },
    ];

    useEffect(() => {
        getUser();
    }, []);

    useEffect(() => {
        const parent = items[0].children.find((item) => item.children?.some((child) => child.key === selected));
        if (parent) setOpenKeys((prev) => (prev.includes(parent.key) ? prev : [...prev, parent.key]));
        if (isMobile && toggled) dispatch({ type: 'MENU_BOX', payload: '' });
    }, [location.pathname]);

    const collapsed = !isMobile && toggled;

    const content = (
        <div className="sider-inner">
            <Link className="sider-brand title_font" to="/dashboard">
                <img src={Logo} width={30} alt="" />
                {!collapsed && <span>FOR PRINT PLUS</span>}
            </Link>
            <div className="sider-user">
                <Avatar size={collapsed ? 36 : 56} src="/img/avatars/avatar.png" alt="user" />
                {!collapsed && (
                    <>
                        <div className="title_font">{state.user.name ? state.user.name : '...'}</div>
                        <small>{translate('administrator')}</small>
                    </>
                )}
            </div>
            <Menu
                theme="dark"
                mode="inline"
                items={items}
                selectedKeys={[selected]}
                {...(collapsed ? {} : { openKeys, onOpenChange: setOpenKeys })}
            />
        </div>
    );

    return (
        <>
            {state.notify.length > 0 && state.notify.map((item, index) => (
                <NoteCard key={`${item.text}-${index}`} note={item} onClose={() => recordCardDelete(item.text)} />
            ))}

            {isMobile ? (
                <Drawer
                    open={toggled}
                    placement="left"
                    size={270}
                    closable={false}
                    onClose={() => dispatch({ type: 'MENU_BOX', payload: '' })}
                    styles={{ body: { padding: 0, background: SIDER_BG } }}
                >
                    {content}
                </Drawer>
            ) : (
                <Layout.Sider
                    className="app-sider"
                    width={260}
                    collapsedWidth={76}
                    collapsed={collapsed}
                    trigger={null}
                >
                    {content}
                </Layout.Sider>
            )}
        </>
    );
};

export default SidebarNav;
