import { useContext, useEffect, useRef, useState } from 'react';
import Nestable from 'react-nestable';
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useForm } from 'react-hook-form';
import { Button, Card, Col, Form, Row, Spin, Tag, Tooltip } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined, SaveOutlined } from "@ant-design/icons";
import { checkTranslate, slugGenerate, translate } from "../../store/hooks/useMix";
import { deleteAlert, requestErrorAlert } from "../../store/hooks/global/useAlert";
import { Context } from "../../store/context/context";
import useHttp from "../../store/hooks/http/useHttp";
import toast from "../../components/ui/feedback";
import PageCard from "../../components/ui/PageCard";
import EntitySelect from "../../components/ui/EntitySelect";
import { FormColumns, SwitchRow } from "../../components/ui/EntityForm";
import { FieldBlock, requiredName, requiredSlug, TextField } from "../../components/ui/FormFields";
import { BOTH_TYPE, isInPlace, menuPlaces, mergePlace } from "./menuPlaces";

const formDefaults = { title: '', slug: '' };
const settingDefaults = { target: null, position: 1, status: 0, customLink: false };

const targetOptions = (items, prefix, emptyLabel) => items.map((item) => ({
    value: `${prefix}${item.id}`,
    label: item.info?.title ?? `${emptyLabel} #${item.id}`,
}));

const MenuList = () => {
    const http = useHttp();
    const { state } = useContext(Context);
    const navigate = useNavigate();
    const params = useParams();
    const location = useLocation();
    const newPosition = location.state?.position ?? settingDefaults.position;
    const requestId = useRef(0);

    const [settings, setSettings] = useState(settingDefaults);
    const [notTranslated, setNotTranslated] = useState(false);
    const [menuItems, setMenuItems] = useState([]);
    const [options, setOptions] = useState({ pages: [], categories: [], statuses: {}, positions: [] });
    const [loadingMenu, setLoadingMenu] = useState(false);
    const [loadingContent, setLoadingContent] = useState(false);
    const [saving, setSaving] = useState(false);
    const [savedCount, setSavedCount] = useState(0);

    const { control, handleSubmit, setValue, reset } = useForm({ defaultValues: formDefaults });

    const languageId = state.form_active_lang.activeLangId;
    const lang = state.lang.code;

    const changeSettings = (changes) => setSettings((prev) => ({ ...prev, ...changes }));

    const getOptions = () => {
        http.get('options/menu').then((response) => {
            if (response.status === 200) {
                const { pages, categories, statuses, positions } = response.data.data;
                setOptions({ pages: pages ?? [], categories: categories ?? [], statuses: statuses ?? {}, positions: positions ?? [] });
            }
        }).catch((err) => {
            console.error(err);
        });
    };

    const getMenu = () => {
        setLoadingMenu(true);
        http.get('menu', { params: { language_id: languageId } }).then((response) => {
            if (response.status === 200) {
                setMenuItems(response.data.data);
            }
        }).catch((err) => {
            console.error(err);
        }).finally(() => {
            setLoadingMenu(false);
        });
    };

    const getEditData = () => {
        const current = ++requestId.current;
        setLoadingContent(true);
        http.get(`menu/${params.id}`, { params: { language_id: languageId || null } }).then((response) => {
            if (current !== requestId.current || response.status !== 200) return;
            const data = response.data.data;
            setNotTranslated(data.info?.language_id !== languageId);
            setValue('title', data.info?.title ?? '');
            setValue('slug', data.info?.slug ?? '');
            setSettings({
                position: data.type,
                target: data.category_id ? `c${data.category_id}` : data.page_id && `p${data.page_id}`,
                status: Number(data.active) === 1 ? 1 : 0,
                customLink: data.meta?.custom_link ?? false,
            });
        }).catch((err) => {
            if (current === requestId.current) requestErrorAlert(err);
        }).finally(() => {
            if (current === requestId.current) setLoadingContent(false);
        });
    };

    const save = (data) => {
        const targetId = Number(settings.target?.slice(1)) || null;
        const isCategory = settings.target?.startsWith('c');
        const payload = {
            ...data,
            language_id: languageId,
            page_id: isCategory ? null : targetId,
            category_id: isCategory ? targetId : null,
            active: String(settings.status),
            has_custom_link: settings.customLink,
            type: settings.position,
        };

        setSaving(true);
        http.post(params.id ? `menu/update/${params.id}` : 'menu', payload).then((response) => {
            toast.success(params.id ? 'Menu Updated!' : 'Menu Created!');
            setSavedCount((count) => count + 1);
            const id = params.id ? response.data.data?.id : response.data.id;
            if (id && String(id) !== String(params.id)) navigate(`/menu/edit/${id}`);
        }).catch(requestErrorAlert).finally(() => {
            setSaving(false);
        });
    };

    const deleteMenu = (id) => http.delete('menu/delete/' + id).then((response) => {
        if (response.status === 200) getMenu();
    }).catch(requestErrorAlert);

    const updateSort = (place, items) => {
        http.post('menu/sort', { pages: mergePlace(menuItems, place, items), language_id: languageId }).then((response) => {
            if (response.status === 200) {
                toast.success('Menu Position is Updated!');
            }
        }).catch(requestErrorAlert).finally(getMenu);
    };

    useEffect(() => {
        getOptions();
        getMenu();
        if (params.id) {
            getEditData();
        } else {
            requestId.current += 1;
            setLoadingContent(false);
            setNotTranslated(false);
            setSettings({ ...settingDefaults, position: newPosition });
            reset(formDefaults);
        }
    }, [languageId, params.id, savedCount, location.key]);

    const getKind = (item) => {
        if (item.meta?.custom_link) return 'ბმული';
        return item.category_id ? 'კატეგორია' : 'გვერდი';
    };

    const renderPlace = (place) => {
        // ამოუცნობი ტიპიც უნდა გამოჩნდეს, თორემ ვეღარ იპოვის ადმინი
        const items = menuItems.filter((item) => isInPlace(item, place)
            || (place.key === 'hidden' && !menuPlaces.some((other) => isInPlace(item, other))));
        const [type] = place.types;

        return (
            <section key={place.key} className="menu-place" aria-label={place.title}>
                <div className="menu-place-head">
                    <div>
                        <h3>{place.title} <span>({items.length})</span></h3>
                        <p>{place.hint}</p>
                    </div>
                    <Tooltip title="აქ დამატება">
                        <Button
                            size="small"
                            icon={<PlusOutlined />}
                            aria-label={`დამატება: ${place.title}`}
                            onClick={() => navigate('/menu', { state: { position: type } })}
                        />
                    </Tooltip>
                </div>
                {items.length > 0 ? (
                    <Nestable
                        group={place.key}
                        items={items}
                        renderItem={renderItem}
                        onChange={({ items: sorted }) => updateSort(place, sorted)}
                    />
                ) : <div className="menu-place-empty">ცარიელია</div>}
            </section>
        );
    };

    const renderItem = ({ item }) => {
        const editing = String(params.id) === String(item.id);
        return (
            <div className={`menu-item${editing ? ' is-editing' : ''}`}>
                <div className="menu-item-text">
                    <strong>{item.info ? item.info.title : 'არ არის ნათარგმნი'}</strong>
                    <Tag color={item.category_id ? 'geekblue' : 'default'}>{getKind(item)}</Tag>
                    {!item.parent_id && Number(item.type) === BOTH_TYPE && (
                        <Tooltip title="ჩანს ზედა მენიუშიც და ფუტერის ნავიგაციაშიც"><Tag color="purple">ორივეგან</Tag></Tooltip>
                    )}
                    {String(item.active) !== String(options.statuses.active ?? 0) && <Tag color="orange">გამორთული</Tag>}
                </div>
                <div className="menu-item-actions">
                    <Button
                        type="text"
                        size="small"
                        icon={<EditOutlined />}
                        aria-label="რედაქტირება"
                        disabled={editing}
                        onClick={() => navigate(`/menu/edit/${item.id}`)}
                    />
                    <Button
                        type="text"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label="წაშლა"
                        disabled={editing}
                        onClick={() => deleteAlert(item.id, deleteMenu)}
                    />
                </div>
            </div>
        );
    };

    const leave = params.id || localStorage.getItem('sureAlert') === '1' ? null : true;

    return (
        <Row gutter={[16, 16]}>
            <Col xs={24} lg={9}>
                <Card title="მენიუს მართვა">
                    <Spin spinning={loadingMenu}>
                        {menuPlaces.map(renderPlace)}
                    </Spin>
                </Card>
            </Col>
            <Col xs={24} lg={15}>
                <PageCard
                    title={params.id ? 'მენიუს რედაქტირება' : 'მენიუს დამატება'}
                    leave={leave}
                    before={params.id && <Link to="/menu">+ ახალი</Link>}
                >
                    {checkTranslate(notTranslated, params.id, state.form_active_lang.label)}
                    {loadingContent ? <div className="center-box"><Spin size="large" /></div> : (
                        <form onSubmit={handleSubmit(save)} noValidate>
                            <Form component={false} layout="vertical">
                                <FormColumns
                                    side={
                                        <>
                                            <FieldBlock label="სტატუსი" htmlFor="menu-status">
                                                <EntitySelect
                                                    id="menu-status"
                                                    showSearch={false}
                                                    value={settings.status}
                                                    onChange={(status) => changeSettings({ status })}
                                                    options={[
                                                        { value: options.statuses.active ?? 0, label: 'ჩანს საიტზე' },
                                                        { value: options.statuses.inactive ?? 1, label: 'გამორთული' },
                                                    ]}
                                                />
                                            </FieldBlock>
                                            <SwitchRow
                                                id="menuSwitch"
                                                label="მორგებული ბმული"
                                                checked={Boolean(settings.customLink)}
                                                onChange={(customLink) => changeSettings({ customLink })}
                                            />
                                        </>
                                    }
                                >
                                    <TextField
                                        control={control}
                                        name="title"
                                        label={translate('name', lang)}
                                        rules={requiredName}
                                        onValue={(value) => setValue('slug', slugGenerate(value))}
                                    />
                                    <TextField control={control} name="slug" label={settings.customLink ? 'ბმული (მაგ. https://facebook.com ან /cart)' : translate('slug', lang)} rules={requiredSlug} />
                                    {!settings.customLink && (
                                        <FieldBlock label="გვერდი ან კატეგორია" htmlFor="menu-page">
                                            <EntitySelect
                                                id="menu-page"
                                                placeholder="აირჩიეთ, რა გაიხსნას დაჭერისას"
                                                value={settings.target}
                                                onChange={(target) => changeSettings({ target })}
                                                options={[
                                                    { label: 'გვერდები', options: targetOptions(options.pages, 'p', 'გვერდი') },
                                                    { label: 'კატეგორიები', options: targetOptions(options.categories, 'c', 'კატეგორია') },
                                                ]}
                                            />
                                        </FieldBlock>
                                    )}
                                    <FieldBlock label="სად გამოჩნდეს" htmlFor="menu-position">
                                        <EntitySelect
                                            id="menu-position"
                                            showSearch={false}
                                            value={settings.position}
                                            onChange={(position) => changeSettings({ position })}
                                            options={options.positions.map((item) => ({ value: item.id, label: item.description }))}
                                        />
                                    </FieldBlock>
                                </FormColumns>
                                <Button type="primary" htmlType="submit" size="large" icon={<SaveOutlined />} loading={saving}>
                                    {translate('saveButton', lang)}
                                </Button>
                            </Form>
                        </form>
                    )}
                </PageCard>
            </Col>
        </Row>
    );
};

export default MenuList;
