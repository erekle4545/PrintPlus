import React from 'react';
import { Input } from 'antd';
import { FieldBlock } from './FormFields';

export const contentTabs = [
    { key: 'main', label: 'საწყისი' },
    { key: 'seo', label: 'SEO Meta Tags' },
];

const fields = [
    ['og-url', 'OG: Url', 'The canonical URL of your object that will be used as its permanent ID in the graph'],
    ['og-type', 'OG: type', 'The type of your object, e.g., "video.movie". Depending on the type you specify, other properties may also be required.'],
    ['og-title', 'OG: Title', 'The title of your object as it should appear within the graph'],
    ['og-description', 'OG: Description', 'A one to two sentence description of your object'],
];

const SeoFields = () => fields.map(([id, label, extra]) => (
    <FieldBlock key={id} label={label} extra={extra} htmlFor={id}>
        <Input id={id} />
    </FieldBlock>
));

export default SeoFields;
