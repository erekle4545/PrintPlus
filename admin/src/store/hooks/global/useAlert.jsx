import React from 'react';
import { Checkbox } from 'antd';
import toast, { feedback } from '../../../components/ui/feedback';

const confirmButtons = {
    okText: 'დიახ',
    cancelText: 'არა',
    centered: true,
};

const detailsList = (details) => {
    if (!details) return null;
    if (typeof details === 'string') return <p>{details}</p>;
    return (
        <ul style={{ paddingLeft: 18, margin: 0 }}>
            {Object.values(details).flat().map((item, index) => (
                <li key={index}>{typeof item === 'string' ? item : JSON.stringify(item)}</li>
            ))}
        </ul>
    );
};

export const deleteAlert = (id, delfunction) => {
    feedback.modal.confirm({
        ...confirmButtons,
        title: 'დარწმუნებული ხართ?',
        content: 'თქვენ ვერ შეძლებთ ამ ობიექტის დაბრუნებას!',
        okButtonProps: { danger: true },
        onOk: () => delfunction(id),
        onCancel: () => toast('მოთხოვნა წაშლის შესახებ გაუქმებულია'),
    });
};

export const errorAlerts = (status, statusText, messages) => {
    feedback.modal.error({
        centered: true,
        title: 'მოხდა შეცდომა',
        content: (
            <>
                <p>Status Code: {status} / Message: {statusText}</p>
                <div style={{ color: '#cf1322' }}>{detailsList(messages)}</div>
            </>
        ),
    });
};

/** axios-ის შეცდომის ჩვენება – მუშაობს მაშინაც, როცა სერვერმა საერთოდ არ უპასუხა */
export const requestErrorAlert = (err) => {
    console.error(err);
    if (!err?.response) {
        errorAlerts('—', err?.message || 'სერვერთან კავშირი ვერ დამყარდა');
        return;
    }
    const { status, statusText, data } = err.response;
    errorAlerts(status, statusText, data?.errors ?? data?.message);
};

export const successAlerts = (status, statusText, messages) => {
    feedback.modal.success({
        centered: true,
        title: 'შესრულებულია',
        content: (
            <>
                <p>Status Code: {status} / Message: {statusText}</p>
                {detailsList(messages)}
            </>
        ),
    });
};

export const successOrder = (title, message) => {
    feedback.modal.success({ centered: true, title, content: message });
};

export const leaveAlert = (switchLang, id, code, label) => {
    let dontShowAgain = false;
    feedback.modal.confirm({
        ...confirmButtons,
        title: 'ნამდვილად გსურთ შეცვალოთ ენა?',
        content: (
            <>
                <p>შეუნახავი ცვლილებები დაიკარგება!</p>
                <Checkbox onChange={(e) => { dontShowAgain = e.target.checked; }}>
                    აღარ მაჩვენო ეს შეტყობინება
                </Checkbox>
            </>
        ),
        onOk: () => {
            localStorage.setItem('sureAlert', dontShowAgain ? '1' : '0');
            switchLang(id, code, label);
        },
    });
};
