import React, { useContext } from 'react';
import { Segmented, Spin } from 'antd';
import { Context } from "../../context/context";
import { leaveAlert } from "./useAlert";

const UseFormLang = ({ leave }) => {
    const { state, dispatch } = useContext(Context);

    const switchLang = (id, code, label) => {
        dispatch({ type: "FORM_ACTIVE_LANG", payload: { activeLangId: id, code: code, label: label } });
    };

    if (!state.form_lang.data) return <Spin size="small" />;

    const languages = state.form_lang.data.filter((item) => item.status === 1);

    const handleChange = (id) => {
        const item = languages.find((lang) => lang.id === id);
        if (leave) {
            leaveAlert(switchLang, item.id, item.code, item.label);
        } else {
            switchLang(item.id, item.code, item.label);
        }
    };

    return (
        <Segmented
            value={state.form_active_lang.activeLangId}
            onChange={handleChange}
            options={languages.map((item) => ({ value: item.id, label: item.code, title: item.label }))}
        />
    );
};

export default UseFormLang;
