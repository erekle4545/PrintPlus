import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AutoComplete, Input, Spin } from "antd";
import { Search } from "lucide-react";
import { Context } from "../../store/context/context";
import useHttp from "../../store/hooks/http/useHttp";
import { RouteLinks } from "../../store/hooks/useRouteLinks";
import navLang from "../../language/langs/nuvLang.json";
import topNavLang from "../../language/langs/topNavLang.json";

const MIN_LENGTH = 2;
const texts = { ...navLang, ...topNavLang };

/** ადმინის განყოფილებები: [სახელის გასაღები, მისამართი] */
const sections = [
    ['dashboard', 'dashboard'],
    ['orders', 'orders'],
    ['promoCodes', RouteLinks.promoCodes],
    ['products', RouteLinks.products],
    ['category', RouteLinks.categories],
    ['colors', RouteLinks.colors],
    ['sizes', RouteLinks.sizes],
    ['materials', RouteLinks.materials],
    ['extras', RouteLinks.extras],
    ['printType', RouteLinks.printType],
    ['menu', 'menu'],
    ['page', RouteLinks.pages],
    ['slider', RouteLinks.sliders],
    ['article', RouteLinks.posts],
    ['services', RouteLinks.services],
    ['gallery', RouteLinks.gallery],
    ['team', RouteLinks.team],
    ['media', 'media-files'],
    ['contact', RouteLinks.editSettings],
    ['users', RouteLinks.users],
    ['language', RouteLinks.lang],
    ['dictionary', RouteLinks.dictionary],
];

const searchLink = (path, text) => `/${path}?search=${encodeURIComponent(text)}`;
const editLink = (resource) => (item) => `/${resource}/edit/${item.id}`;

/**
 * სერვერის პასუხის ჯგუფები
 * label – სახელის გასაღები, link – სად გადადის ჩანაწერი, list – სია, სადაც ყველა შედეგი ჩანს
 */
const groups = {
    order: { label: 'orders', link: (item) => `/orders?order=${item.id}`, list: 'orders' },
    product: { label: 'products', link: editLink('product') },
    category: { label: 'category', link: editLink('category') },
    page: { label: 'page', link: editLink('page') },
    service: { label: 'services', link: editLink('service') },
    post: { label: 'article', link: editLink('post') },
    slider: { label: 'slider', link: editLink('slider') },
    gallery: { label: 'gallery', link: editLink('gallery') },
    team: { label: 'team', link: editLink('team') },
    // მომხმარებელს და პრომო კოდს ცალკე გვერდი არ აქვს: სია მხოლოდ მას აჩვენებს
    user: { label: 'users', link: (item) => searchLink(RouteLinks.users, item.email || item.title), list: RouteLinks.users },
    promo: { label: 'promoCodes', link: (item) => searchLink(RouteLinks.promoCodes, item.title), list: RouteLinks.promoCodes },
};

const HeaderSearch = () => {
    const { state } = useContext(Context);
    const http = useHttp();
    const navigate = useNavigate();
    const requestId = useRef(0);
    const [text, setText] = useState('');
    const [found, setFound] = useState([]);
    const [status, setStatus] = useState('');

    const translate = (key) => texts[key][state.lang.code] || texts[key][localStorage.getItem('lang')] || texts[key].GE;
    const search = text.trim();
    const enough = search.length >= MIN_LENGTH;

    useEffect(() => {
        const current = ++requestId.current;
        setFound([]);
        setStatus(enough ? 'loading' : '');
        if (!enough) return undefined;

        const timer = setTimeout(() => {
            http.get('search', { params: { search } }).then(({ data }) => {
                if (current !== requestId.current) return;
                setFound(data);
                setStatus('');
            }).catch(() => {
                if (current === requestId.current) setStatus('error');
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const matchedSections = enough
        ? sections.filter(([key]) => Object.values(texts[key]).some((name) => name.toLowerCase().includes(search.toLowerCase())))
        : [];

    const options = [
        matchedSections.length > 0 && {
            label: translate('sections'),
            options: matchedSections.map(([key, path]) => ({ value: `/${path}`, label: translate(key) })),
        },
        ...found.map(({ type, total, items }) => {
            const { label, link, list } = groups[type];
            const more = total > items.length;
            return {
                label: more ? `${translate(label)} (${items.length} / ${total})` : translate(label),
                options: [
                    ...items.map((item) => ({
                        key: `${type}-${item.id}`,
                        value: link(item),
                        label: (
                            <div className="search-item">
                                <strong>{item.title}</strong>
                                {item.note && <span className="text-muted">{item.note}</span>}
                            </div>
                        ),
                    })),
                    more && list && { value: searchLink(list, search), label: <a>{translate('showAll')} ({total})</a> },
                ].filter(Boolean),
            };
        }),
    ].filter(Boolean);

    const emptyText = {
        loading: <Spin size="small" />,
        error: translate('searchError'),
    }[status] ?? translate('nothingFound');

    return (
        <AutoComplete
            className="header-search"
            classNames={{ popup: { root: 'header-search-popup' } }}
            popupMatchSelectWidth={false}
            listHeight={420}
            value={text}
            options={options}
            defaultActiveFirstOption
            notFoundContent={enough ? <div className="search-empty">{emptyText}</div> : null}
            onSearch={setText}
            onClear={() => setText('')}
            onSelect={(path) => {
                setText('');
                navigate(path);
            }}
        >
            <Input allowClear maxLength={100} prefix={<Search />} placeholder={translate('search')} aria-label={translate('search')} />
        </AutoComplete>
    );
};

export default HeaderSearch;
