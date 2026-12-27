import React, { useState } from 'react';
import { Button, Input, Space } from 'antd';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { FieldBlock } from '@/components/ui/FormFields';
import toast from '@/components/ui/feedback';
import OptionsLayout, { PriceField, priceTag } from './OptionsLayout';
import useOptionList from './useOptionList';

const nameColumn = { title: 'სახელი', dataIndex: 'name', render: (name) => <strong>{name}</strong> };

/**
 * ოფშენი სახელითა და ბეის ფასით. გვერდს შეუძლია დაამატოს თავისი ველები:
 * fields – დამატებითი ველები; validate – მათი შემოწმება; getPayload – მათი მონაცემები;
 * onFill(item | null) – ველების შევსება რედაქტირებისას ან გასუფთავება
 */
const NamedOption = ({
    endpoint,
    texts,
    leadColumns = [],
    extraColumns = [],
    fields,
    validate,
    getPayload,
    onFill,
}) => {
    const list = useOptionList(endpoint);
    const [name, setName] = useState('');
    const [basePrice, setBasePrice] = useState(null);
    const [editingId, setEditingId] = useState(null);

    const fill = (item) => {
        setEditingId(item?.id ?? null);
        setName(item?.name ?? '');
        setBasePrice(item?.base_price ? parseFloat(item.base_price) : null);
        onFill?.(item);
    };

    const handleEdit = (item) => {
        fill(item);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubmit = async () => {
        if (!name.trim() || (validate && !validate())) {
            toast.error(texts.required ?? 'გთხოვთ შეიყვანოთ სახელი');
            return;
        }
        const saved = await list.save({
            name,
            base_price: basePrice || null,
            ...(getPayload ? getPayload() : {}),
        }, editingId);
        if (saved) fill(null);
    };

    const form = (
        <>
            <FieldBlock label="სახელი" required htmlFor="option-name">
                <Input
                    id="option-name"
                    placeholder={texts.placeholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onPressEnter={handleSubmit}
                />
            </FieldBlock>
            {fields}
            <PriceField value={basePrice} onChange={setBasePrice} />
            {name && (
                <FieldBlock label="პრევიუ">
                    <div className="option-preview">
                        <strong>{name}</strong>
                        {basePrice ? priceTag(basePrice) : null}
                    </div>
                </FieldBlock>
            )}
            <Space.Compact block>
                {editingId && <Button block onClick={() => fill(null)} disabled={list.loading}>გაუქმება</Button>}
                <Button
                    block
                    type="primary"
                    icon={editingId ? <EditOutlined /> : <PlusOutlined />}
                    onClick={handleSubmit}
                    loading={list.loading}
                    disabled={!name}
                >
                    {editingId ? 'განახლება' : 'დამატება'}
                </Button>
            </Space.Compact>
        </>
    );

    return (
        <OptionsLayout
            formTitle={editingId ? texts.edit : texts.create}
            form={form}
            listTitle={texts.list}
            emptyText={texts.empty}
            list={list}
            columns={[...leadColumns, nameColumn, ...extraColumns]}
            onEdit={handleEdit}
            editingId={editingId}
        />
    );
};

export default NamedOption;
