import React, { useContext, useEffect, useState } from "react";
import { Button, Card, Col, Form, Row } from "antd";
import { useForm } from "react-hook-form";
import { LockOutlined, MailOutlined, SaveOutlined } from "@ant-design/icons";
import { Context } from "../../store/context/context";
import useHttp from "../../store/hooks/http/useHttp";
import { requestErrorAlert } from "../../store/hooks/global/useAlert";
import { TextField } from "../../components/ui/FormFields";
import toast from "../../components/ui/feedback";

const emailRules = {
    required: 'შეიყვანეთ ელ. ფოსტა',
    pattern: { value: /^\S+@\S+\.\S+$/, message: 'ელ. ფოსტა არასწორია' },
};
const currentPasswordRules = { required: 'შეიყვანეთ მიმდინარე პაროლი' };
const passwordRules = {
    required: 'შეიყვანეთ ახალი პაროლი',
    validate: (value) => (value.length >= 8 && [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].every((part) => part.test(value)))
        || 'მინიმუმ 8 სიმბოლო: დიდი და პატარა ლათინური ასო, ციფრი და სპეციალური სიმბოლო (მაგ. !)',
};

/** ერთი ბარათი თავისი ფორმით; სერვერის შეცდომები შესაბამის ველებთან ჩნდება */
const ProfileForm = ({ title, icon, url, form, buttonText, onSaved, children }) => {
    const http = useHttp();
    const [saving, setSaving] = useState(false);

    const save = (values) => {
        setSaving(true);
        return http.put(url, values).then(onSaved).catch((err) => {
            const errors = err.response?.status === 422 ? err.response.data.errors : null;
            if (!errors) return requestErrorAlert(err);
            Object.entries(errors).forEach(([name, messages]) => form.setError(name, { message: messages[0] }));
        }).finally(() => setSaving(false));
    };

    return (
        <Card title={<>{icon} {title}</>} style={{ height: '100%' }}>
            <form onSubmit={form.handleSubmit(save)} noValidate>
                <Form component={false} layout="vertical">
                    {children}
                    <Button type="primary" htmlType="submit" size="large" block loading={saving} icon={<SaveOutlined />}>
                        {buttonText}
                    </Button>
                </Form>
            </form>
        </Card>
    );
};

const Profile = () => {
    const { state, dispatch } = useContext(Context);
    const emailForm = useForm({ defaultValues: { email: '', current_password: '' } });
    const passwordForm = useForm({ defaultValues: { current_password: '', password: '', password_confirmation: '' } });

    useEffect(() => {
        emailForm.reset({ email: state.user.email ?? '', current_password: '' });
    }, [state.user.email]);

    const emailSaved = (response) => {
        dispatch({ type: 'USER', payload: response.data.user });
        emailForm.reset({ email: response.data.user.email, current_password: '' });
        toast.success('ელ. ფოსტა შეიცვალა');
    };

    const passwordSaved = () => {
        passwordForm.reset();
        toast.success('პაროლი შეიცვალა');
    };

    return (
        <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
                <ProfileForm
                    title="ელ. ფოსტის შეცვლა"
                    icon={<MailOutlined />}
                    url="profile/email"
                    form={emailForm}
                    buttonText="ელ. ფოსტის შენახვა"
                    onSaved={emailSaved}
                >
                    <TextField control={emailForm.control} name="email" label="ელ. ფოსტა" type="email" autoComplete="username" rules={emailRules} />
                    <TextField
                        control={emailForm.control}
                        name="current_password"
                        id="email-current-password"
                        label="მიმდინარე პაროლი"
                        password
                        autoComplete="current-password"
                        rules={currentPasswordRules}
                    />
                </ProfileForm>
            </Col>
            <Col xs={24} lg={12}>
                <ProfileForm
                    title="პაროლის შეცვლა"
                    icon={<LockOutlined />}
                    url="profile/password"
                    form={passwordForm}
                    buttonText="პაროლის შენახვა"
                    onSaved={passwordSaved}
                >
                    <TextField
                        control={passwordForm.control}
                        name="current_password"
                        label="მიმდინარე პაროლი"
                        password
                        autoComplete="current-password"
                        rules={currentPasswordRules}
                    />
                    <TextField
                        control={passwordForm.control}
                        name="password"
                        label="ახალი პაროლი"
                        password
                        autoComplete="new-password"
                        rules={passwordRules}
                    />
                    <TextField
                        control={passwordForm.control}
                        name="password_confirmation"
                        label="გაიმეორეთ ახალი პაროლი"
                        password
                        autoComplete="new-password"
                        rules={{
                            required: 'გაიმეორეთ ახალი პაროლი',
                            validate: (value, values) => value === values.password || 'პაროლები არ ემთხვევა',
                        }}
                    />
                    <p className="text-muted">პაროლის შეცვლის შემდეგ სხვა მოწყობილობებზე ხელახლა შესვლა იქნება საჭირო.</p>
                </ProfileForm>
            </Col>
        </Row>
    );
};

export default Profile;
