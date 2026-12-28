import { useEffect } from 'react';
import { App as AntdApp, ConfigProvider } from 'antd';
import kaGE from 'antd/locale/ka_GE';
import dayjs from 'dayjs';
import 'dayjs/locale/ka';
import { LucideProvider } from 'lucide-react';
import { feedback } from './feedback';

dayjs.locale('ka');

const theme = {
    token: {
        colorPrimary: '#2f6fed',
        colorInfo: '#2f6fed',
        colorBgLayout: '#f3f5f9',
        borderRadius: 8,
        fontFamily: '"FiraGO-Book", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        controlHeight: 36,
    },
    components: {
        Layout: { headerBg: '#ffffff', headerPadding: '0 20px', headerHeight: 60 },
        Menu: {
            itemHeight: 40,
            itemBorderRadius: 8,
            itemColor: '#3b475a',
            groupTitleColor: '#66738a',
            groupTitleFontSize: 12,
            itemHoverBg: '#f2f5fa',
            itemSelectedBg: '#e8f0ff',
            itemSelectedColor: '#1d56c9',
            subMenuItemSelectedColor: '#1d56c9',
            subMenuItemBg: 'transparent',
        },
        Card: { headerFontSize: 15 },
        Table: { headerBg: '#f7f9fc' },
    },
};

// message / modal ეგზემპლარების მიწოდება React-ის გარეთ არსებული ფუნქციებისთვის
const FeedbackBridge = () => {
    const { message, modal } = AntdApp.useApp();

    useEffect(() => {
        feedback.message = message;
        feedback.modal = modal;
    }, [message, modal]);

    return null;
};

const AntdProvider = ({ children }) => (
    <ConfigProvider locale={kaGE} theme={theme}>
        <AntdApp message={{ maxCount: 4, top: 70 }}>
            <FeedbackBridge />
            {/* ხატულა ტექსტის ზომისაა, ისევე როგორც antd-ის ხატულები */}
            <LucideProvider size="1em">{children}</LucideProvider>
        </AntdApp>
    </ConfigProvider>
);

export default AntdProvider;
