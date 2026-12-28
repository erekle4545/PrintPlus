"use client";

import { useLanguage } from "@/context/LanguageContext";
import React, { useState, useEffect } from "react";
import styles from "./Profile.module.css";
import TextField from "@/shared/components/ui/textfield/Textfield";
import { Alert } from "@/shared/components/ui/alert/alert";
import Button from "@/shared/components/ui/button/Button";
import { useProfile } from "@/shared/hooks/profile/useProfile";

// Skeleton Loader Component
const SkeletonLoader = () => {
    return (
        <div className={styles.profileSkeletonContainer}>
            {/* Skeleton Field 1 */}
            <div className={styles.profileSkeletonField}>
                <div className={styles.profileSkeletonLabel} />
                <div className={styles.profileSkeletonInput} />
            </div>

            {/* Skeleton Field 2 */}
            <div className={styles.profileSkeletonField}>
                <div className={styles.profileSkeletonLabel} />
                <div className={styles.profileSkeletonInput} />
            </div>

            {/* Skeleton Field 3 */}
            <div className={styles.profileSkeletonField}>
                <div className={styles.profileSkeletonLabel} />
                <div className={styles.profileSkeletonInput} />
            </div>

            {/* Skeleton Button */}
            <div className={styles.profileSkeletonButtonWrapper}>
                <div className={styles.profileSkeletonButton} />
            </div>
        </div>
    );
};

export default function ProfileForm() {
    const { t } = useLanguage();
    const { profile, loading, error, updateProfile } = useProfile();

    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        email: ""
    });
    const [showAlert, setShowAlert] = useState(false);
    const [updateSuccess, setUpdateSuccess] = useState(false);

    // პროფილის მონაცემების ჩატვირთვა
    useEffect(() => {
        if (profile) {
            setFormData({
                name: profile.name || "",
                phone: profile.phone || "",
                email: profile.email || ""
            });
        }
    }, [profile]);

    // ფორმის ცვლილებების დამუშავება
    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
        setShowAlert(false);
        setUpdateSuccess(false);
    };

    // ფორმის გაგზავნა
    const handleSubmit = async () => {
        // ვალიდაცია
        if (!formData.name.trim() || !formData.phone.trim() || !formData.email.trim()) {
            setShowAlert(true);
            return;
        }

        try {
            await updateProfile(formData);
            setUpdateSuccess(true);
            setShowAlert(false);
        } catch (err) {
            setShowAlert(true);
        }
    };

    // თუ იტვირთება და პროფილი არ არის, აჩვენე Skeleton
    if (loading && !profile) {
        return (
            <div data-aos="fade-up">
                <SkeletonLoader />
            </div>
        );
    }

    return (
        <div data-aos="fade-up">
            {/* Error Alert */}
            {(showAlert || error) && (
                <div className={styles.errorBox}>
                    <Alert
                        className={"w-100"}
                        message={t(error || 'profile.fill.all')}
                        type="error"
                    />
                </div>
            )}

            {/* Success Alert */}
            {updateSuccess && (
                <div className={styles.successBox}>
                    <Alert
                        className={"w-100"}
                        message={t('profile.saved')}
                        type="success"
                    />
                </div>
            )}

            {/* Form */}
            <div className={styles.formWrapper}>
                <TextField
                    label={t('auth.full.name')}
                    placeholder={t('checkout.form.name.placeholder')}
                    className="text_font"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    disabled={loading}
                />
                <TextField
                    label={t('profile.phone')}
                    placeholder={t('profile.phone.placeholder')}
                    className="text_font"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    disabled={loading}
                />
                <TextField
                    label={t('email')}
                    placeholder={t('auth.email.required')}
                    className="text_font"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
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