import { useContext, useEffect, useRef, useState } from 'react';
import { Button, ColorPicker, Drawer, Form, Input, InputNumber, Space } from 'antd';
import useHttp from '../../store/hooks/http/useHttp.jsx';
import UseFileManager from '../../store/hooks/global/useFileManager';
import { Context } from '../../store/context/context';
import { FieldBlock } from '../ui/FormFields';
import toast from '../ui/feedback';

const NO_COVERS = [];

/** ახალი ფერის/ზომის/მასალის... დამატება არჩევის პანელიდან გაუსვლელად */
export default function NewAttributeDrawer({ type, open, onClose, onCreated }) {
    const http = useHttp();
    const { state, dispatch } = useContext(Context);
    const productCovers = useRef(null);
    const [data, setData] = useState({});
    const [loading, setLoading] = useState(false);
    const [coverTypes, setCoverTypes] = useState([]);

    const isMaterial = type.key === 'materials';
    const isSize = type.key === 'sizes';
    const isColor = type.key === 'colors';

    const change = (changes) => setData((prev) => ({ ...prev, ...changes }));

    useEffect(() => {
        if (!open || !isMaterial) return undefined;

        // მასალის ფოტოც და პროდუქტის ფოტოც ერთსა და იმავე გლობალურ სიაში ინახება:
        // პროდუქტის არჩეულ ფოტოებს ვიმახსოვრებთ და დახურვისას უკან ვაბრუნებთ
        productCovers.current = { covers: state.selected_covers, cart: state.cart };
        http.get('options/page').then((response) => {
            if (response.status === 200) setCoverTypes(response.data.data.coverTypes);
        }).catch((error) => {
            console.error('შეცდომა cover types-ის ჩატვირთვისას:', error);
        });

        return () => {
            dispatch({ type: 'SELECTED_COVERS', payload: productCovers.current.covers });
            dispatch({ type: 'CART', payload: productCovers.current.cart });
        };
    }, [open, isMaterial]);

    const close = () => {
        setData({});
        onClose();
    };

    const save = async () => {
        if (!data.name?.trim() || (isSize && (!data.width || !data.height))) {
            toast.error('გთხოვთ შეავსოთ ყველა სავალდებულო ველი');
            return;
        }

        const payload = { ...data };
        if (isMaterial) {
            const covers = Array.isArray(state.selected_covers) ? state.selected_covers : null;
            payload.cover_id = covers && covers.map((item) => item.id);
            payload.cover_type = covers && covers.map((item) => item.coverType);
        }
        if (isSize) {
            payload.value = `${data.width}x${data.height}`;
        }
        if (isColor) {
            payload.type = 'word';
            payload.value = data.value || '#000000';
        }

        setLoading(true);
        try {
            const response = await http.post(type.endpoint, payload);
            if (response.status === 200 || response.status === 201) {
                toast.success('წარმატებით დაემატა!');
                close();
                onCreated();
            }
        } catch (error) {
            console.error('Error adding item:', error);
            toast.error(error.response?.data?.message || 'დამატება ვერ მოხერხდა');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Drawer
            open={open}
            placement="right"
            size="min(440px, 100vw)"
            title={type.createLabel}
            destroyOnHidden
            onClose={close}
            footer={
                <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button onClick={close} disabled={loading}>გაუქმება</Button>
                    <Button type="primary" onClick={save} loading={loading}>დამატება</Button>
                </Space>
            }
        >
            <Form component={false} layout="vertical">
                <FieldBlock label="სახელი" required htmlFor="new-attribute-name">
                    <Input
                        id="new-attribute-name"
                        value={data.name ?? ''}
                        onChange={(e) => change({ name: e.target.value })}
                        onPressEnter={save}
                    />
                </FieldBlock>
                {isColor && (
                    <FieldBlock label="ფერი">
                        <ColorPicker
                            showText
                            disabledAlpha
                            value={data.value || '#000000'}
                            onChange={(color) => change({ value: color.toHexString() })}
                        />
                    </FieldBlock>
                )}
                {isSize && (
                    <>
                        <FieldBlock label="სიგანე" required htmlFor="new-attribute-width">
                            <InputNumber
                                id="new-attribute-width"
                                min={1}
                                precision={0}
                                style={{ width: '100%' }}
                                value={data.width}
                                onChange={(width) => change({ width })}
                            />
                        </FieldBlock>
                        <FieldBlock label="სიმაღლე" required htmlFor="new-attribute-height">
                            <InputNumber
                                id="new-attribute-height"
                                min={1}
                                precision={0}
                                style={{ width: '100%' }}
                                value={data.height}
                                onChange={(height) => change({ height })}
                            />
                        </FieldBlock>
                    </>
                )}
                {isMaterial && <UseFileManager coverTypes={coverTypes} updateData={NO_COVERS} editing={false} />}
                <FieldBlock label="ბეის ფასი (არასავალდებულო)" htmlFor="new-attribute-price">
                    <InputNumber
                        id="new-attribute-price"
                        min={0}
                        step={0.01}
                        suffix="₾"
                        style={{ width: '100%' }}
                        value={data.base_price}
                        onChange={(base_price) => change({ base_price })}
                    />
                </FieldBlock>
            </Form>
        </Drawer>
    );
}
