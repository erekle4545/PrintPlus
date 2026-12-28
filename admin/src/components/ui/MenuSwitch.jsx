import React from 'react';
import { Link } from 'react-router-dom';
import EntitySelect from './EntitySelect';
import { SwitchRow } from './EntityForm';

/** ახალი გვერდის ან კატეგორიის მენიუში ჩასმა; დამატების შემდეგ ამას მენიუს გვერდი მართავს */
const MenuSwitch = ({ isEdit, checked, onChange, position, onPosition, positions = [] }) => {
    if (isEdit) return <div className="switch-row"><Link to="/menu">მენიუში განთავსების მართვა</Link></div>;

    return (
        <>
            <SwitchRow id="toMenuSwitch" label="მენიუში დამატება" checked={checked} onChange={onChange} />
            {checked && (
                <EntitySelect
                    aria-label="სად გამოჩნდეს"
                    showSearch={false}
                    popupMatchSelectWidth={false}
                    value={position}
                    onChange={onPosition}
                    options={positions.map((item) => ({ value: item.id, label: item.description }))}
                />
            )}
        </>
    );
};

export default MenuSwitch;
