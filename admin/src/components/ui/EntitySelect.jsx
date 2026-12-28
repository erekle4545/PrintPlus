import React from 'react';
import { Select } from 'antd';

/**
 * antd Select, რომელიც მნიშვნელობებს ტიპის მიუხედავად ადარებს (1 და '1' ერთი და იგივეა),
 * რადგან API ზოგ ველს რიცხვად, ზოგს კი სტრიქონად აბრუნებს.
 */
const EntitySelect = ({ value, options = [], ...rest }) => {
    const empty = value === null || value === undefined || value === '';
    const matched = empty ? undefined : options.flatMap((item) => item.options ?? item).find((item) => String(item.value) === String(value));

    return (
        <Select
            showSearch={{ optionFilterProp: 'label' }}
            style={{ width: '100%' }}
            {...rest}
            value={matched?.value}
            options={options}
        />
    );
};

export default EntitySelect;
