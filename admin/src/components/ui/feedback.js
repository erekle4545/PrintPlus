/**
 * antd-ის message / modal ეგზემპლარები, რომლებიც React-ის კონტექსტის გარეთაც
 * (useAlert, axios handlers) გამოიყენება. ივსება AntdProvider-იდან.
 */
export const feedback = {
    message: null,
    modal: null,
};

const show = (type) => (content, options = {}) => {
    const { duration, ...rest } = options;
    feedback.message?.open({
        type,
        content,
        duration: duration ?? (type === 'error' ? 5 : 3),
        ...rest,
    });
};

const toast = show('info');
toast.success = show('success');
toast.error = show('error');
toast.warning = show('warning');
toast.info = show('info');

export default toast;
