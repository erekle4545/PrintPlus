import React, { useContext } from 'react';
import { Button } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { translate } from "../useMix";
import { Context } from "../../context/context";

const UseButtonBar = ({ loading }) => {
    const { state } = useContext(Context);

    return (
        <Button type="primary" htmlType="submit" size="large" block loading={loading} icon={<SaveOutlined />} className="button_font">
            {translate('saveButton', state.lang.code)}
        </Button>
    );
};

export default UseButtonBar;
