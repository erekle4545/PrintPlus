import React from 'react';
import { Badge, Button, Card, Col, Form, InputNumber, Row, Space, Table, Tag, Tooltip } from 'antd';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { FieldBlock } from '@/components/ui/FormFields';

export const priceTag = (price) => (price
    ? <Tag color="green">{parseFloat(price).toFixed(2)} ₾</Tag>
    : <Tag>არ არის მითითებული</Tag>);

export const PriceField = ({ value, onChange }) => (
    <FieldBlock
        label="ბეის ფასი (არასავალდებულო)"
        htmlFor="option-price"
        extra="თუ ფასი არ არის მითითებული, შეიძლება მიეთითოს შემდგომში"
    >
        <InputNumber
            id="option-price"
            min={0}
            step={0.01}
            suffix="₾"
            placeholder="0.00"
            style={{ width: '100%' }}
            value={value}
            onChange={onChange}
        />
    </FieldBlock>
);

/** ოფშენის გვერდის ჩარჩო: მარცხნივ ფორმა, მარჯვნივ სია გვერდებით */
const OptionsLayout = ({ formTitle, form, listTitle, emptyText, list, columns, onEdit, editingId }) => {
    const allColumns = [
        ...columns,
        {
            title: 'ბეის ფასი',
            dataIndex: 'base_price',
            width: 170,
            render: priceTag,
        },
        {
            title: 'დამატების თარიღი',
            dataIndex: 'created_at',
            width: 150,
            render: (value) => (value ? new Date(value).toLocaleDateString('ka-GE') : '-'),
        },
        {
            title: 'მოქმედება',
            key: 'actions',
            align: 'right',
            width: 110,
            render: (_, item) => (
                <Space>
                    {onEdit && (
                        <Tooltip title="რედაქტირება">
                            <Button icon={<EditOutlined />} aria-label="რედაქტირება" onClick={() => onEdit(item)} />
                        </Tooltip>
                    )}
                    <Tooltip title="წაშლა">
                        <Button
                            danger
                            icon={<DeleteOutlined />}
                            aria-label="წაშლა"
                            disabled={editingId === item.id}
                            onClick={() => list.remove(item.id)}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    return (
        <Row gutter={[16, 16]}>
            <Col xs={24} lg={9} xl={8}>
                <Card title={formTitle} className="sticky-card">
                    <Form component={false} layout="vertical">{form}</Form>
                </Card>
            </Col>
            <Col xs={24} lg={15} xl={16}>
                <Card
                    title={listTitle}
                    extra={<Badge count={list.total} showZero overflowCount={9999} color="#2f6fed" />}
                >
                    <Table
                        rowKey="id"
                        size="middle"
                        columns={allColumns}
                        dataSource={list.rows}
                        loading={list.loading}
                        scroll={{ x: 'max-content' }}
                        locale={{ emptyText }}
                        rowClassName={(item) => (item.id === editingId ? 'row-editing' : '')}
                        pagination={{
                            current: list.page,
                            pageSize: list.pageSize,
                            total: list.total,
                            showSizeChanger: false,
                            hideOnSinglePage: true,
                            onChange: list.setPage,
                        }}
                    />
                </Card>
            </Col>
        </Row>
    );
};

export default OptionsLayout;
