import { useState, useEffect, useContext } from 'react';
import { Button, Card, Col, Row, Select, Space, Switch, Table, Tooltip } from 'antd';
import { DeleteOutlined, ExclamationCircleOutlined, SaveOutlined } from '@ant-design/icons';
import Countries from '../language/langs/country.json';
import useHttp from '../store/hooks/http/useHttp';
import { deleteAlert, requestErrorAlert } from "../store/hooks/global/useAlert";
import { Context } from "../store/context/context";
import LangFlag from "../components/ui/LangFlag";
import toast from '../components/ui/feedback';

const countryOptions = Countries.map((country) => ({
    value: country.code,
    label: `${country.label} (${country.code}) +${country.phone}`,
}));

const CreateLang = () => {
    const http = useHttp();
    const { dispatch } = useContext(Context);

    const [chooseLang, setChooseLang] = useState(null);
    const [langData, setLangData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const getLangs = () => {
        setLoading(true);
        return http.get('languages').then((response) => {
            setLangData(response.data.data);
            dispatch({ type: 'FORM_LANG', payload: response.data });
            const defaultLang = response.data.data.find((item) => item.default === 1);
            if (defaultLang) {
                dispatch({
                    type: "FORM_ACTIVE_LANG",
                    payload: { activeLangId: defaultLang.id, code: defaultLang.code, label: defaultLang.label },
                });
            }
        }).catch(requestErrorAlert).finally(() => setLoading(false));
    };

    const updateLang = (url, data, successText) => http.put(url, data).then((response) => {
        if (response.status === 200) {
            toast.success(successText);
        }
    }).catch(requestErrorAlert).finally(getLangs);

    const handleChangeSwitchLangStatus = (id, checked) =>
        updateLang(`lang/update_status/${id}`, { status: checked }, 'ენის აქტივაციის სტატუსი შეიცვლა');

    const handleChangeSwitchLangDefault = (id, checked) =>
        updateLang(`lang/update_default/${id}`, { default: checked }, 'მთავარი ენის ცვლილება განხორციელდა');

    const addLanguage = () => {
        if (langData.some((item) => item.code === chooseLang.code)) {
            toast.error(`${chooseLang.label} უკვე დამატებულია!`);
            return;
        }

        setSaving(true);
        http.post("languages", {
            label: chooseLang.label,
            code: chooseLang.code,
            default: 0,
            status: 0,
        }).then((response) => {
            if (response.status === 200) {
                setLangData((prev) => [{
                    id: response.data.id,
                    code: chooseLang.code,
                    label: chooseLang.label,
                    default: response.data.default,
                }, ...prev]);
                setChooseLang(null);
                toast.success(`${chooseLang.label} ენა წარმატებით დაემატა`);
            }
        }).catch(requestErrorAlert).finally(() => setSaving(false));
    };

    const deleteLang = (id) => http.delete(`lang/delete/${id}`).then((response) => {
        if (response.status === 200) {
            setLangData((prev) => prev.filter((item) => item.id !== id));
        }
    }).catch(requestErrorAlert);

    useEffect(() => {
        getLangs();
    }, []);

    const columns = [
        {
            title: 'ენა',
            dataIndex: 'label',
            render: (label, lang) => <Space><LangFlag code={lang.code} />{label}</Space>,
        },
        { title: 'კოდი', dataIndex: 'code', width: 90 },
        {
            title: 'აქტიური',
            width: 100,
            render: (_, lang) => (
                <Switch
                    size="small"
                    aria-label={`${lang.label} – აქტიური`}
                    checked={lang.status === 1}
                    onChange={(checked) => handleChangeSwitchLangStatus(lang.id, checked)}
                />
            ),
        },
        {
            title: 'მთავარი',
            width: 100,
            render: (_, lang) => (
                <Switch
                    size="small"
                    aria-label={`${lang.label} – მთავარი`}
                    checked={lang.default === 1}
                    onChange={(checked) => handleChangeSwitchLangDefault(lang.id, checked)}
                />
            ),
        },
        {
            title: '',
            width: 60,
            align: 'right',
            render: (_, lang) => (lang.default === 1 || lang.status === 1 || langData.length <= 1
                ? (
                    <Tooltip title="აქტიური ან მთავარი ენის წაშლა შეუძლებელია">
                        <ExclamationCircleOutlined style={{ color: 'orange' }} />
                    </Tooltip>
                )
                : (
                    <Button
                        danger
                        type="text"
                        icon={<DeleteOutlined />}
                        aria-label="წაშლა"
                        onClick={() => deleteAlert(lang.id, deleteLang)}
                    />
                )),
        },
    ];

    return (
        <Row gutter={[16, 16]}>
            <Col xs={24} lg={10}>
                <Card title="ენის დამატება">
                    <Select
                        allowClear
                        showSearch={{ optionFilterProp: 'label' }}
                        style={{ width: '100%', marginBottom: 16 }}
                        placeholder="აირჩიეთ ქვეყანა"
                        aria-label="აირჩიეთ ქვეყანა"
                        value={chooseLang?.code}
                        options={countryOptions}
                        optionRender={(option) => <Space><LangFlag code={option.value} />{option.label}</Space>}
                        onChange={(code) => setChooseLang(Countries.find((country) => country.code === code) ?? null)}
                    />
                    <Button type="primary" icon={<SaveOutlined />} disabled={!chooseLang} loading={saving} onClick={addLanguage}>
                        შენახვა
                    </Button>
                </Card>
            </Col>
            <Col xs={24} lg={14}>
                <Card title="დამატებული ენები">
                    <p className="text-muted">ამ დანართით შეგიძლიათ მონიშნოთ მთავარი ენა და წაშალოთ ნებისმიერი ენა</p>
                    <Table
                        rowKey="id"
                        size="middle"
                        columns={columns}
                        dataSource={langData}
                        loading={loading}
                        pagination={false}
                        scroll={{ x: 'max-content' }}
                    />
                </Card>
            </Col>
        </Row>
    );
};

export default CreateLang;
