import { useContext, useEffect, useRef, useState } from 'react';
import Nestable from 'react-nestable';
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from 'react-hook-form';
import { Button, Card, Col, Empty, Form, Row, Spin, Tag } from "antd";
import { DeleteOutlined, EditOutlined, SaveOutlined } from "@ant-design/icons";
import { checkTranslate, slugGenerate, translate } from "../../store/hooks/useMix";
import { deleteAlert, requestErrorAlert } from "../../store/hooks/global/useAlert";
import { Context } from "../../store/context/context";
import useHttp from "../../store/hooks/http/useHttp";
import toast from "../../components/ui/feedback";
import PageCard from "../../components/ui/PageCard";
import EntitySelect from "../../components/ui/EntitySelect";
import { FormColumns, SwitchRow } from "../../components/ui/EntityForm";
import { FieldBlock, requiredName, requiredSlug, TextField } from "../../components/ui/FormFields";

const formDefaults = { title: '', slug: '' };
const settingDefaults = { pageId: 0, position: 1, status: 0, customLink: false };

const MenuList = () => {
    const http = useHttp();
    const { state } = useContext(Context);
    const navigate = useNavigate();
    const params = useParams();
    const requestId = useRef(0);

    const [settings, setSettings] = useState(settingDefaults);
    const [notTranslated, setNotTranslated] = useState(false);
    const [menuItems, setMenuItems] = useState([]);
    const [options, setOptions] = useState({ pages: [], statuses: {}, positions: [] });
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
                const { pages, statuses, positions } = response.data.data;
                setOptions({ pages: pages ?? [], statuses: statuses ?? {}, positions: positions ?? [] });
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
                pageId: data.page_id,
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
        const payload = {
            ...data,
            language_id: languageId,
            page_id: settings.pageId,
            active: String(settings.status),
            dropdown: 1,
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

    const updateSort = ({ items }) => {
        http.post('menu/sort', { pages: items }).then((response) => {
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
            setSettings(settingDefaults);
            reset(formDefaults);
        }
    }, [languageId, params.id, savedCount]);

    const renderItem = ({ item }) => {
        const editing = String(params.id) === String(item.id);
        return (
            <div className={`menu-item${editing ? ' is-editing' : ''}`}>
                <div className="menu-item-text">
                    <strong>{item.info ? item.info.title : 'არ არის ნათარგმნი'}</strong>
                    <Tag color={item?.category_id ? 'geekblue' : 'default'}>{item?.category_id ? 'კატეგორია' : 'გვერდი'}</Tag>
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
                        {menuItems.length || loadingMenu
                            ? <Nestable items={menuItems} renderItem={renderItem} onChange={updateSort} />
                            : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="მენიუ ცარიელია" />}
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
                                                        { value: options.statuses.active ?? 0, label: 'Active' },
                                                        { value: options.statuses.inactive ?? 1, label: 'Inactive' },
                                                    ]}
                                                />
                                            </FieldBlock>
                                            <FieldBlock label="მენიუს განთავსება" htmlFor="menu-position">
                                                <EntitySelect
                                                    id="menu-position"
                                                    showSearch={false}
                                                    value={settings.position}
                                                    onChange={(position) => changeSettings({ position })}
                                                    options={options.positions.map((item) => ({ value: item.id, label: item.description }))}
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
                                    <TextField control={control} name="slug" label={translate('slug', lang)} rules={requiredSlug} />
                                    {settings.customLink !== true && (
                                        <FieldBlock label="მენიუს გვერდი" htmlFor="menu-page">
                                            <EntitySelect
                                                id="menu-page"
                                                placeholder={translate('pageName', lang)}
                                                value={settings.pageId}
                                                onChange={(pageId) => changeSettings({ pageId })}
                                                options={options.pages.map((item) => ({
                                                    value: item.id,
                                                    label: item.info?.title ?? `გვერდი #${item.id}`,
                                                }))}
                                            />
                                        </FieldBlock>
                                    )}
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
