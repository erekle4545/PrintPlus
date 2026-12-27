import { useState } from 'react';
import { Col, InputNumber, Row, Tag } from 'antd';
import { FieldBlock } from '@/components/ui/FormFields';
import NamedOption from './NamedOption';

const texts = {
    create: 'ახალი ზომა',
    edit: 'ზომის რედაქტირება',
    list: 'შენახული ზომები',
    empty: 'ჯერ არაა დამატებული ზომები',
    placeholder: 'მაგ: ბალიშისთვის',
    required: 'გთხოვთ შეავსოთ ყველა ველი',
};

const extraColumns = [
    { title: 'ზომა', dataIndex: 'value', width: 140, render: (value) => <Tag color="blue">{value}</Tag> },
];

export default function Sizes() {
    const [width, setWidth] = useState(null);
    const [height, setHeight] = useState(null);

    const fields = (
        <Row gutter={12}>
            <Col span={12}>
                <FieldBlock label="სიგანე" required htmlFor="size-width">
                    <InputNumber
                        id="size-width"
                        min={1}
                        precision={0}
                        placeholder="მაგ: 200"
                        style={{ width: '100%' }}
                        value={width}
                        onChange={setWidth}
                    />
                </FieldBlock>
            </Col>
            <Col span={12}>
                <FieldBlock label="სიმაღლე" required htmlFor="size-height">
                    <InputNumber
                        id="size-height"
                        min={1}
                        precision={0}
                        placeholder="მაგ: 100"
                        style={{ width: '100%' }}
                        value={height}
                        onChange={setHeight}
                    />
                </FieldBlock>
            </Col>
        </Row>
    );

    return (
        <NamedOption
            endpoint="sizes"
            texts={texts}
            extraColumns={extraColumns}
            fields={fields}
            validate={() => Boolean(width && height)}
            getPayload={() => ({
                width: parseInt(width),
                height: parseInt(height),
                value: `${width}x${height}`,
            })}
            onFill={(size) => {
                setWidth(size?.width ?? null);
                setHeight(size?.height ?? null);
            }}
        />
    );
}
