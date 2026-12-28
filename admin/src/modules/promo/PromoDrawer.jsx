import React, { useEffect, useState } from "react";
import { Button, Col, DatePicker, Drawer, Form, Input, InputNumber, Row, Segmented, Space, Switch } from "antd";
import dayjs from "dayjs";
import useHttp from "../../store/hooks/http/useHttp";
import { requestErrorAlert } from "../../store/hooks/global/useAlert";
import { FieldBlock } from "../../components/ui/FormFields";
import toast from "../../components/ui/feedback";

const emptyPromo = { code: '', note: '', type: 'percent', value: null, usage_limit: null, usage_limit_per_user: 1, active: true };

/** სიის ყოველი კოდი ერთხელ გამოიყენება */
const emptyList = { ...emptyPromo, batch: '', count: 100, prefix: '', usage_limit: 1 };

const upperCase = (text) => text.replace(/[a-z]/g, (letter) => letter.toUpperCase());

/** ერთმანეთში ასარევი სიმბოლოების გარეშე (0/O, 1/I/L) */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const randomCode = () => Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) => LETTERS[n % LETTERS.length]).join('');

/** promo – არსებული კოდი, ახლის დამატებისას {}, კოდების სიის შექმნისას { bulk: true } */
const PromoDrawer = ({ promo, onClose, onSaved }) => {
    const http = useHttp();
    const [data, setData] = useState(emptyPromo);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const bulk = Boolean(data.bulk);
    const percent = data.type === 'percent';
    const change = (changes) => {
        setData((prev) => ({ ...prev, ...changes }));
        setErrors((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(changes).map((key) => [key, undefined])) }));
    };

    useEffect(() => {
        if (!promo) return;
        setData({ ...(promo.bulk ? emptyList : emptyPromo), ...promo });
        setErrors({});
    }, [promo]);

    const save = async () => {
        setSaving(true);
        try {
            if (bulk) await http.post('promo-codes/generate', data);
            else if (data.id) await http.put(`promo-codes/${data.id}`, data);
            else await http.post('promo-codes', data);

            toast.success(bulk ? `შეიქმნა ${data.count} კოდი` : data.id ? 'პრომო კოდი განახლდა' : 'პრომო კოდი დაემატა');
            onSaved(bulk ? data.batch.trim() : undefined);
        } catch (err) {
            const messages = err?.response?.status === 422 && err.response.data?.errors;
            if (messages) setErrors(Object.fromEntries(Object.entries(messages).map(([key, list]) => [key, list[0]])));
            else requestErrorAlert(err);
        } finally {
            setSaving(false);
        }
    };

    const numberField = (name, label, extra, props = {}) => (
        <FieldBlock label={label} htmlFor={`promo-${name}`} error={errors[name]} extra={extra}>
            <InputNumber
                id={`promo-${name}`}
                style={{ width: '100%' }}
                min={0}
                placeholder="შეზღუდვის გარეშე"
                value={data[name]}
                onChange={(value) => change({ [name]: value })}
                {...props}
            />
        </FieldBlock>
    );

    const dayField = (name, label, placeholder, toTime) => (
        <FieldBlock label={label} htmlFor={`promo-${name}`} error={errors[name]}>
            <DatePicker
                id={`promo-${name}`}
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder={placeholder}
                value={data[name] ? dayjs(data[name]) : null}
                onChange={(day) => change({ [name]: day ? toTime(day).toISOString() : null })}
            />
        </FieldBlock>
    );

    return (
        <Drawer
            open={Boolean(promo)}
            size={460}
            title={bulk ? 'კოდების სიის შექმნა' : data.id ? 'პრომო კოდის რედაქტირება' : 'ახალი პრომო კოდი'}
            onClose={onClose}
            footer={(
                <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
                    <Button onClick={onClose}>გაუქმება</Button>
                    <Button type="primary" loading={saving} onClick={save}>{bulk ? 'შექმნა' : 'შენახვა'}</Button>
                </Space>
            )}
        >
            <Form component={false} layout="vertical">
                {bulk ? (
                    <>
                        <FieldBlock label="სიის სახელი" required htmlFor="promo-batch" error={errors.batch} extra="ამ სახელით იპოვით სიას და გადმოწერთ Excel-ში">
                            <Input
                                id="promo-batch"
                                maxLength={100}
                                placeholder="მაგ. საახალწლო აქცია"
                                value={data.batch}
                                onChange={(e) => change({ batch: e.target.value })}
                            />
                        </FieldBlock>
                        <Row gutter={12}>
                            <Col span={12}>{numberField('count', 'რამდენი კოდი', undefined, { precision: 0, min: 1, placeholder: '100' })}</Col>
                            <Col span={12}>
                                <FieldBlock label="კოდის დასაწყისი" htmlFor="promo-prefix" error={errors.prefix} extra="არასავალდებულო">
                                    <Input
                                        id="promo-prefix"
                                        maxLength={20}
                                        placeholder="მაგ. SALE-"
                                        value={data.prefix}
                                        onChange={(e) => change({ prefix: upperCase(e.target.value) })}
                                    />
                                </FieldBlock>
                            </Col>
                        </Row>
                    </>
                ) : (
                    <FieldBlock label="კოდი" required htmlFor="promo-code" error={errors.code} extra="ლათინური ასოები და ციფრები, მაგ. SALE10">
                        <Space.Compact style={{ width: '100%' }}>
                            <Input
                                id="promo-code"
                                maxLength={50}
                                value={data.code}
                                onChange={(e) => change({ code: upperCase(e.target.value) })}
                            />
                            <Button onClick={() => change({ code: randomCode() })}>შექმნა</Button>
                        </Space.Compact>
                    </FieldBlock>
                )}

                <FieldBlock label="ფასდაკლება" required htmlFor="promo-value" error={errors.value}>
                    <Space.Compact style={{ width: '100%' }}>
                        <Segmented
                            value={data.type}
                            onChange={(type) => change({ type })}
                            options={[{ value: 'percent', label: 'პროცენტი' }, { value: 'fixed', label: 'თანხა' }]}
                        />
                        <InputNumber
                            id="promo-value"
                            style={{ flex: 1, marginInlineStart: 8 }}
                            min={0}
                            max={percent ? 100 : undefined}
                            suffix={percent ? '%' : '₾'}
                            value={data.value}
                            onChange={(value) => change({ value })}
                        />
                    </Space.Compact>
                </FieldBlock>

                {numberField('usage_limit', bulk ? 'რამდენჯერ მუშაობს თითო კოდი' : 'სულ რამდენჯერ შეიძლება გამოიყენონ', bulk ? undefined : 'ერთი ადამიანისთვის მიცემულ კოდზე მიუთითეთ 1', { precision: 0, min: 1 })}
                {numberField('usage_limit_per_user', 'რამდენჯერ ერთ მომხმარებელს', undefined, { precision: 0, min: 1 })}
                {numberField('min_total', 'შეკვეთის მინიმალური თანხა', undefined, { suffix: '₾' })}
                {percent && numberField('max_discount', 'მაქსიმალური ფასდაკლება', 'მაგ. 10%, მაგრამ არაუმეტეს 50 ₾-ისა', { suffix: '₾' })}

                <Row gutter={12}>
                    <Col span={12}>{dayField('starts_at', 'მოქმედებს დღიდან', 'დღესვე', (day) => day.startOf('day'))}</Col>
                    <Col span={12}>{dayField('ends_at', 'ბოლო დღე', 'უვადოდ', (day) => day.endOf('day'))}</Col>
                </Row>

                {!bulk && (
                    <FieldBlock label="შენიშვნა" htmlFor="promo-note" error={errors.note} extra="მხოლოდ ადმინისტრატორი ხედავს, მაგ. ვის მიეცით კოდი">
                        <Input id="promo-note" maxLength={255} value={data.note ?? ''} onChange={(e) => change({ note: e.target.value })} />
                    </FieldBlock>
                )}

                <Space>
                    <Switch id="promo-active" checked={data.active} onChange={(active) => change({ active })} />
                    <label htmlFor="promo-active">ჩართულია</label>
                </Space>
            </Form>
        </Drawer>
    );
};

export default PromoDrawer;
