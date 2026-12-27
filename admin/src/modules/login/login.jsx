import React, { useEffect, useContext, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, Button, Card, Checkbox, Form, Input, Typography } from "antd";
import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { Context } from "../../store/context/context";
import { useLocation, useNavigate } from "react-router-dom";
import useHttp from "../../store/hooks/http/useHttp";
import LangData from "../../language/langs/loginLang.json";
import toast from "../../components/ui/feedback";
import { FieldBlock } from "../../components/ui/FormFields";
import Logo from "@/assets/img/logo.png";

const Login = () => {
    const http = useHttp();
    const { state, dispatch } = useContext(Context);

    const [loginState, setLoginState] = useState({});
    const [loginErrors, setLoginErrors] = useState({
        email: null,
        password: null,
        message: null
    });

    const [loading, setLoading] = useState(false);

    const { control, handleSubmit } = useForm();

    const navigate = useNavigate();
    const location = useLocation();

    const translate = (key) => {
        return (
            LangData[key]?.[state.lang.code] ??
            LangData[key]?.[localStorage.getItem("lang")]
        );
    };

    // ---------------------------
    // LOGIN → API
    // ---------------------------
    const checkAuth = (data) => {
        setLoading(true);
        setLoginState({});
        setLoginErrors({ email: null, password: null, message: null });
        http.post("login", data)
            .then((response) => {
                if (response.status === 200) {
                    dispatch({ type: "AUTH", payload: true });
                    dispatch({ type: "USER", payload: response.data.user });

                    toast.success(translate("authorizationSuccessfully"));

                    localStorage.setItem("token", response.data.token);
                    dispatch({ type: "ACCESS_TOKEN", payload: response.data.token });

                    navigate("/dashboard");
                } else {
                    toast.error(translate("authorizationFailed"));
                    setLoginState({
                        text: translate("emailOrPasswordIsIncorrect")
                    });
                }
            })
            .catch((err) => {
                const res = err.response?.data || {};
                setLoginErrors({
                    email: res.errors?.email || null,
                    password: res.errors?.password || null,
                    message: res.message || res.error || (err.response ? null : "სერვერთან კავშირი ვერ დამყარდა")
                });
            })
            .finally(() => setLoading(false));
    };

    // ---------------------------
    // LOAD EFFECTS
    // ---------------------------
    useEffect(() => {
        if (!localStorage.getItem("lang")) {
            localStorage.setItem("lang", "GE");
            window.location.reload();
        }

        if (location.pathname === "/login" && state.auth === true) {
            navigate("/dashboard");
        }
    }, []);

    return (
        <main className="login-page">
            <Card className="login-card">
                <div className="login-head">
                    <img src={Logo} width={56} alt="" />
                    <Typography.Title level={3} className="title_font">ავტორიზაცია</Typography.Title>
                </div>

                {(loginErrors.message || loginState.text) && (
                    <Alert
                        type="error"
                        showIcon
                        style={{ marginBottom: 16 }}
                        title={loginErrors.message || loginState.text}
                    />
                )}

                <form onSubmit={handleSubmit(checkAuth)} noValidate>
                    <Form component={false} layout="vertical">
                        <Controller
                            control={control}
                            name="email"
                            defaultValue=""
                            rules={{ required: translate("emailIsRequired"), pattern: /^\S+@\S+$/i }}
                            render={({ field, fieldState }) => (
                                <FieldBlock
                                    label={translate("email")}
                                    htmlFor="login-email"
                                    error={
                                        (fieldState.error && translate("pleaseEnterAnEmail")) ||
                                        (loginErrors.email && translate("emailCouldNotBeFound"))
                                    }
                                >
                                    <Input
                                        {...field}
                                        id="login-email"
                                        type="email"
                                        size="large"
                                        autoComplete="username"
                                        prefix={<UserOutlined />}
                                        placeholder={translate("enterEmail")}
                                    />
                                </FieldBlock>
                            )}
                        />
                        <Controller
                            control={control}
                            name="password"
                            defaultValue=""
                            rules={{
                                required: translate("passwordIsRequired"),
                                minLength: { value: 8, message: translate("passwordMust") }
                            }}
                            render={({ field, fieldState }) => (
                                <FieldBlock
                                    label={translate("password")}
                                    htmlFor="login-password"
                                    error={fieldState.error?.message || (loginErrors.password && translate("notMatch"))}
                                >
                                    <Input.Password
                                        {...field}
                                        id="login-password"
                                        size="large"
                                        autoComplete="current-password"
                                        prefix={<LockOutlined />}
                                        placeholder={translate("enterPassword")}
                                    />
                                </FieldBlock>
                            )}
                        />
                        <Controller
                            control={control}
                            name="remember"
                            defaultValue={true}
                            render={({ field }) => (
                                <Checkbox
                                    ref={field.ref}
                                    checked={Boolean(field.value)}
                                    onChange={(e) => field.onChange(e.target.checked)}
                                >
                                    {translate("rememberPassword")}
                                </Checkbox>
                            )}
                        />
                        <Button
                            block
                            type="primary"
                            size="large"
                            htmlType="submit"
                            className="title_font login-submit"
                            loading={loading}
                        >
                            {translate("login")}
                        </Button>
                    </Form>
                </form>
            </Card>
        </main>
    );
};

export default Login;
