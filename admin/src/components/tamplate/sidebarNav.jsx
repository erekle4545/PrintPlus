import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button, Drawer, Grid, Layout, Menu } from "antd";
import {
    BookOpen,
    FileText,
    FolderOpen,
    Gift,
    Globe,
    House,
    LayoutGrid,
    LayoutTemplate,
    ListOrdered,
    MapPin,
    ShoppingCart,
    Tags,
    TextAlignStart,
    User,
    X,
} from "lucide-react";
import Draggable from 'react-draggable';
import { Context } from "../../store/context/context";
import LangData from "../../language/langs/nuvLang.json";
import useHttp from "../../store/hooks/http/useHttp";
import { RouteLinks } from "../../store/hooks/useRouteLinks";

// რედაქტირების გვერდი მენიუში შესაბამის სიას მონიშნავს
// Many computers have no font with Georgian capital letters
const upperCase = (letter) => (/[ა-ჿ]/.test(letter) ? letter : letter.toUpperCase());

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
                    icon={<X />}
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

    const group = (key, label, icon, children) => ({ key: `group-${key}`, label, icon, children });
    const section = (key, children) => ({ key: `section-${key}`, type: 'group', label: translate(key), children });

    const sections = [
        section('home', [
            link('dashboard', translate('dashboard'), <House />),
            link('orders', translate('orders'), <ShoppingCart />),
            link(RouteLinks.promoCodes, translate('promoCodes'), <Gift />),
        ]),
        section('catalog', [
            group('product', translate('products'), <Tags />, [
                link(RouteLinks.products, translate('all')),
                link(RouteLinks.createProduct, translate('add')),
            ]),
            group('category', translate('category'), <LayoutGrid />, [
                link(RouteLinks.categories, translate('all')),
                link(RouteLinks.createCategory, translate('add')),
            ]),
            group('options', translate('options'), <ListOrdered />, [
                link(RouteLinks.colors, translate('colors')),
                link(RouteLinks.sizes, translate('sizes')),
                link(RouteLinks.materials, translate('materials')),
                link(RouteLinks.extras, translate('extras')),
                link(RouteLinks.printType, translate('printType')),
            ]),
        ]),
        section('site', [
            link('menu', translate('menu'), <TextAlignStart />),
            group('page', translate('page'), <FileText />, [
                link(RouteLinks.pages, translate('all')),
                link(RouteLinks.createPage, translate('add')),
            ]),
            group('content', translate('content'), <LayoutTemplate />, [
                link(RouteLinks.sliders, translate('slider')),
                link(RouteLinks.posts, translate('article')),
                link(RouteLinks.services, translate('services')),
                link(RouteLinks.gallery, translate('gallery')),
            ]),
            link('media-files', translate('media'), <FolderOpen />),
            link(RouteLinks.editSettings, translate('contact'), <MapPin />),
        ]),
        section('settings', [
            link(RouteLinks.users, translate('users'), <User />),
            link(RouteLinks.lang, translate('language'), <Globe />),
            link(RouteLinks.dictionary, translate('dictionary'), <BookOpen />),
        ]),
    ];

    useEffect(() => {
        getUser();
    }, []);

    useEffect(() => {
        const parent = sections.flatMap((item) => item.children).find((item) => item.children?.some((child) => child.key === selected));
        if (parent) setOpenKeys((prev) => (prev.includes(parent.key) ? prev : [...prev, parent.key]));
        if (isMobile && toggled) dispatch({ type: 'MENU_BOX', payload: '' });
    }, [location.pathname]);

    const collapsed = !isMobile && toggled;

    const content = (
        <div className={`sider-inner${collapsed ? ' is-collapsed' : ''}`}>
            <Link className="brand sider-brand" to="/dashboard" aria-label="SSR soft">
                <strong>SSR</strong>
                {!collapsed && <span>soft</span>}
            </Link>
            <Menu
                className="sider-menu"
                mode="inline"
                items={sections}
                selectedKeys={[selected]}
                {...(collapsed ? {} : { openKeys, onOpenChange: setOpenKeys })}
            />
            <Link className="sider-user" to={`/${RouteLinks.profile}`} title="პროფილი">
                <span className="sider-user-letter">{upperCase((state.user.name || '?').charAt(0))}</span>
                {!collapsed && (
                    <span className="sider-user-text">
                        <strong>{state.user.name || '...'}</strong>
                        <small>{translate('administrator')}</small>
                    </span>
                )}
            </Link>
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
                    styles={{ body: { padding: 0 } }}
                >
                    {content}
                </Drawer>
            ) : (
                <Layout.Sider
                    className="app-sider"
                    theme="light"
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
