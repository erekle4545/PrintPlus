"use client";

import React, { useState } from "react";
import styles from "../Profile.module.css";
import TextField from "@/shared/components/ui/textfield/Textfield";
import { Alert } from "@/shared/components/ui/alert/alert";
import Button from "@/shared/components/ui/button/Button";
import { useChangePassword } from "@/shared/hooks/profile/useChangePassword";
import { useLanguage } from "@/context/LanguageContext";

export default function ChangePassword() {
    const { t } = useLanguage();
    const { loading, error, success, updatePassword, resetState } = useChangePassword();

    const [formData, setFormData] = useState({
        current_password: "",
        new_password: "",
        new_password_confirmation: ""
    });
    const [showAlert, setShowAlert] = useState(false);

    // ფორმის ცვლილებების დამუშავება
    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
        setShowAlert(false);
        resetState();
    };

    // ფორმის გაგზავნა
    const handleSubmit = async () => {
        // ვალიდაცია
        if (!formData.current_password || !formData.new_password || !formData.new_password_confirmation) {
            setShowAlert(true);
            return;
        }

        // პაროლების შემოწმება
        if (formData.new_password !== formData.new_password_confirmation) {
            setShowAlert(true);
            return;
        }

        // პაროლის სიგრძის შემოწმება
        if (formData.new_password.length < 8) {
            setShowAlert(true);
            return;
        }

        try {
            await updatePassword(formData);
            // წარმატების შემთხვევაში ფორმის გასუფთავება
            setFormData({
                current_password: "",
                new_password: "",
                new_password_confirmation: ""
            });
        } catch (err) {
            console.error('Password change error:', err);
        }
    };

    return (
        <div data-aos="fade-up">
            {/* Error Alert */}
            {(showAlert || error) && (
                <div className={styles.errorBox}>
                    <Alert
                        className={"w-100"}
                        message={
                            t(error ||
                            (formData.new_password !== formData.new_password_confirmation
                                ? "auth.password.mismatch"
                                : formData.new_password.length < 8
                                    ? "profile.password.short"
                                    : "profile.fill.all"))
                        }
                        type="error"
                    />
                </div>
            )}

            {/* Success Alert */}
            {success && (
                <div className={styles.successBox}>
                    <Alert
                        className={"w-100"}
                        message={t('profile.password.saved')}
                        type="success"
                    />
                </div>
            )}

            {/* Form */}
            <div className={styles.formWrapper}>
                <TextField
                    label={t('profile.password.old')}
                    placeholder="********"
                    type="password"
                    className="text_font"
                    value={formData.current_password}
                    onChange={(e) => handleChange("current_password", e.target.value)}
                    disabled={loading}
                />
                <TextField
                    label={t('profile.password.new')}
                    placeholder="********"
                    type="password"
                    className="text_font"
                    value={formData.new_password}
                    onChange={(e) => handleChange("new_password", e.target.value)}
                    disabled={loading}
                />
                <TextField
                    label={t('repeat.password')}
                    placeholder="********"
                    type="password"
                    className="text_font"
                    value={formData.new_password_confirmation}
                    onChange={(e) => handleChange("new_password_confirmation", e.target.value)}
                    disabled={loading}
                />

                {/* Button */}
                <div className="text-center">
                    <Button
                        size={"sm"}
                        type={"button"}
                        variant={"my-btn-blue"}
                        className={
                            "justify-content-center title_font fw-bolder w-100"
                        }
                        onClick={handleSubmit}
                        disabled={loading}
                    >
                        {loading ? t('checkout.loading') : t('profile.save')}
                    </Button>
                </div>
            </div>
        </div>
    );
}