import { useState } from 'react';
import { Button, ColorPicker, Input, Segmented, Space, Tag } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { FieldBlock } from '@/components/ui/FormFields';
import toast from '@/components/ui/feedback';
import OptionsLayout, { PriceField } from './OptionsLayout';
import useOptionList from './useOptionList';

const MAX_GRADIENT_COLORS = 4;

const typeOptions = [
    { value: 'word', label: 'ფერი' },
    { value: 'gradient', label: 'გრადიენტი' },
];

const isValidColor = (color) => {
    if (!color) return false;
    const style = new Option().style;
    style.color = color;
    return style.color !== '';
};

const toBackground = (type, colors) => (type === 'gradient' && colors.length >= 2
    ? `linear-gradient(to right, ${colors.join(', ')})`
    : colors[0]);

const columns = [
    {
        title: 'ფერი',
        width: 80,
        render: (_, color) => <span className="attr-swatch" style={{ background: color.value }} />,
    },
    {
        title: 'სახელი',
        render: (_, color) => (
            <div className="attr-text">
                {color.name && <strong>{color.name}</strong>}
                <span className={color.name ? 'text-muted' : ''}>{color.value}</span>
            </div>
        ),
    },
    {
        title: 'ტიპი',
        dataIndex: 'type',
        width: 120,
        render: (type) => <Tag>{type === 'word' ? 'ფერი' : 'გრადიენტი'}</Tag>,
    },
];

export default function Colors() {
    const list = useOptionList('colors');
    const [inputType, setInputType] = useState('word');
    const [inputs, setInputs] = useState(['']);
    const [colorName, setColorName] = useState('');
    const [basePrice, setBasePrice] = useState(null);

    const maxColors = inputType === 'gradient' ? MAX_GRADIENT_COLORS : 1;
    const selectedColors = inputs.filter(Boolean);
    const hasInvalid = selectedColors.some((color) => !isValidColor(color));

    const changeType = (type) => {
        setInputType(type);
        setInputs(['']);
    };

    const changeColor = (index, value) => setInputs((prev) => {
        const next = Array.from({ length: maxColors }, (_, i) => prev[i] ?? '');
        next[index] = value;
        return next;
    });

    const handleAddColor = async () => {
        if (!selectedColors.length) {
            toast.error('გთხოვთ აირჩიოთ ფერი');
            return;
        }
        const saved = await list.save({
            name: colorName || null,
            value: inputType === 'word' ? selectedColors[0] : `linear-gradient(to right, ${selectedColors.join(', ')})`,
            type: inputType,
            colors: selectedColors,
            base_price: basePrice || null,
        });
        if (saved) {
            setInputs(['']);
            setColorName('');
            setBasePrice(null);
        }
    };

    const form = (
        <>
            <FieldBlock label="სახელი (არასავალდებულო)" htmlFor="color-name">
                <Input
                    id="color-name"
                    placeholder="მაგ: ძირითადი ლურჯი"
                    value={colorName}
                    onChange={(e) => setColorName(e.target.value)}
                />
            </FieldBlock>
            <PriceField value={basePrice} onChange={setBasePrice} />
            <FieldBlock>
                <Segmented block value={inputType} onChange={changeType} options={typeOptions} />
            </FieldBlock>
            {Array.from({ length: maxColors }, (_, index) => {
                const value = inputs[index] ?? '';
                const invalid = value && !isValidColor(value);
                return (
                    <FieldBlock
                        key={index}
                        label={maxColors > 1 ? `ფერი ${index + 1}` : 'ფერი'}
                        htmlFor={`color-value-${index}`}
                        error={invalid ? 'არასწორი ფორმატი' : undefined}
                    >
                        <Space.Compact block>
                            <ColorPicker
                                value={value && !invalid ? value : '#000000'}
                                onChange={(color) => changeColor(index, color.toHexString())}
                            />
                            <Input
                                id={`color-value-${index}`}
                                placeholder="#FF5733"
                                value={value}
                                onChange={(e) => changeColor(index, e.target.value)}
                            />
                        </Space.Compact>
                    </FieldBlock>
                );
            })}
            {selectedColors.length > 0 && !hasInvalid && (
                <FieldBlock label="პრევიუ">
                    <div className="color-preview" style={{ background: toBackground(inputType, selectedColors) }} />
                </FieldBlock>
            )}
            <Button
                block
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddColor}
                loading={list.loading}
                disabled={!selectedColors.length}
            >
                დამატება
            </Button>
        </>
    );

    return (
        <OptionsLayout
            formTitle="ახალი ფერი"
            form={form}
            listTitle="შენახული ფერები"
            emptyText="ჯერ არაა დამატებული ფერები"
            list={list}
            columns={columns}
        />
    );
}
