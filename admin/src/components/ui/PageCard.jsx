import React, { useContext } from 'react';
import { Card, Space } from 'antd';
import { Context } from '../../store/context/context';
import UseFormLang from '../../store/hooks/global/useFormLang';
import LangFlag from './LangFlag';

/**
 * გვერდის მთავარი ბარათი: სათაური არჩეული ენის დროშით და ენის გადამრთველით
 * lang: false – ენის გარეშე; leave – ენის შეცვლამდე გაფრთხილების ჩვენება
 */
const PageCard = ({ title, lang = true, leave = null, before, extra, children, ...rest }) => {
    const { state } = useContext(Context);

    return (
        <Card
            title={
                <Space size={10} wrap>
                    {before}
                    {lang && <LangFlag code={state.form_active_lang.code} />}
                    <span>{title}</span>
                </Space>
            }
            extra={
                (lang || extra) && (
                    <Space wrap>
                        {extra}
                        {lang && <UseFormLang leave={leave} />}
                    </Space>
                )
            }
            {...rest}
        >
            {children}
        </Card>
    );
};

export default PageCard;
