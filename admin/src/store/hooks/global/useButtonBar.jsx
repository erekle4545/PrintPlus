import React, { useContext } from 'react';
import { Button } from 'antd';
import { Save } from 'lucide-react';
import { translate } from "../useMix";
import { Context } from "../../context/context";

const UseButtonBar = ({ loading }) => {
    const { state } = useContext(Context);

    return (
        <Button type="primary" htmlType="submit" size="large" block loading={loading} icon={<Save />} className="button_font">
            {translate('saveButton', state.lang.code)}
        </Button>
    );
};

export default UseButtonBar;
