import { useState } from 'react';
import { Badge, Button, Card, Empty, InputNumber, Tabs, Tooltip } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import Thumb from '../ui/Thumb';
import AttributesDrawer from './AttributesDrawer';
import { attributeTypes, toSelectedItem } from './attributeTypes';

/**
 * პროდუქტის ოფშენები (ფერები, ზომები, მასალები, ბეჭდვის ტიპები, დამატებითი).
 * value – { colors, sizes, materials, print_types, extras }; onChange იღებს განახლებულ ობიექტს.
 */
export default function ProductAttributes({ value, onChange, includeMaterials = false, includePrintTypes = false }) {
    const [activeTab, setActiveTab] = useState(attributeTypes[0].key);
    const [drawerType, setDrawerType] = useState(null);

    const types = attributeTypes.filter((type) =>
        (type.key !== 'materials' || includeMaterials) && (type.key !== 'print_types' || includePrintTypes));

    const setItems = (type, items) => onChange({ ...value, [type.key]: items });

    const toggleItem = (type, item) => {
        const items = value[type.key];
        setItems(type, items.some((s) => s.id === item.id)
            ? items.filter((s) => s.id !== item.id)
            : [...items, toSelectedItem(item)]);
    };

    const changePrice = (type, id, price) => setItems(type, value[type.key].map((item) =>
        (item.id === id ? { ...item, custom_price: parseFloat(price) || 0 } : item)));

    const removeItem = (type, id) => setItems(type, value[type.key].filter((item) => item.id !== id));

    const renderSelected = (type) => {
        const items = value[type.key];
        return (
            <>
                <Button
                    type="dashed"
                    block
                    icon={<PlusOutlined />}
                    onClick={() => setDrawerType(type)}
                >
                    {type.addLabel}
                </Button>
                {!items.length && (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={type.emptyLabel} />
                )}
                {items.length > 0 && (
                    <ul className="attr-list">
                        {items.map((item) => (
                            <li key={item.id} className="attr-item">
                                {type.key === 'colors' && <span className="attr-swatch" style={{ background: item.value }} />}
                                {type.key === 'materials' && <Thumb path={item.covers?.[0]?.path} alt={item.name} size={44} />}
                                <div className="attr-text">
                                    <strong>{item.name || item.value}</strong>
                                    {type.showValue && <span className="text-muted">{item.value}</span>}
                                </div>
                                <InputNumber
                                    className="attr-price"
                                    aria-label={`${item.name || item.value} – ფასი`}
                                    value={item.custom_price}
                                    step={0.01}
                                    suffix="₾"
                                    onChange={(price) => changePrice(type, item.id, price)}
                                />
                                <Tooltip title="ამოღება">
                                    <Button
                                        danger
                                        type="text"
                                        icon={<DeleteOutlined />}
                                        aria-label="ამოღება"
                                        onClick={() => removeItem(type, item.id)}
                                    />
                                </Tooltip>
                            </li>
                        ))}
                    </ul>
                )}
            </>
        );
    };

    return (
        <Card
            type="inner"
            title={`ფერები, ზომები${includeMaterials ? ', მასალები' : ''}${includePrintTypes ? ', ბეჭდვის ტიპები' : ''} და დამატებითი`}
        >
            <Tabs
                activeKey={activeTab}
                onChange={setActiveTab}
                items={types.map((type) => ({
                    key: type.key,
                    label: (
                        <span>
                            {type.tabLabel}{' '}
                            <Badge count={value[type.key].length} showZero color={value[type.key].length ? '#2f6fed' : '#bfbfbf'} size="small" />
                        </span>
                    ),
                    children: renderSelected(type),
                }))}
            />
            <AttributesDrawer
                type={drawerType}
                selected={drawerType ? value[drawerType.key] : []}
                onToggle={(item) => toggleItem(drawerType, item)}
                onClose={() => setDrawerType(null)}
            />
        </Card>
    );
}
