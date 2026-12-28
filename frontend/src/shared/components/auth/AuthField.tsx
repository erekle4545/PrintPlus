'use client';

import { InputHTMLAttributes, useId, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    /** Icon at the end of the field; a password has the "show" button instead */
    icon?: string;
    error?: string;
    /** Shown under the field while it has no error */
    hint?: string;
}

/** A field of the login and registration pages, with its error under it */
export default function AuthField({ icon, error, hint, type, ...input }: AuthFieldProps) {
    const { t } = useLanguage();
    const noteId = useId();
    const [visible, setVisible] = useState(false);
    const isPassword = type === 'password';

    return (
        <div className="mb-2">
            <div className="form-group has-right-icon">
                <input
                    {...input}
                    type={isPassword && visible ? 'text' : type}
                    className={`form-control form-control-md ${error ? 'is-invalid' : ''}`}
                    aria-label={input.placeholder}
                    aria-invalid={!!error}
                    aria-describedby={error || hint ? noteId : undefined}
                />
                {isPassword ? (
                    <button
                        type="button"
                        className="right-icon btn-eye"
                        aria-label={t(visible ? 'auth.password.hide' : 'auth.password.show')}
                        onClick={() => setVisible((value) => !value)}
                    >
                        <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                    </button>
                ) : (
                    <span className={`right-icon bi ${icon}`}></span>
                )}
            </div>
            {error && <div id={noteId} className="text-danger small mt-1 px-2" role="alert">{error}</div>}
            {!error && hint && <div id={noteId} className="text-muted small mt-1 px-2">{hint}</div>}
        </div>
    );
}
