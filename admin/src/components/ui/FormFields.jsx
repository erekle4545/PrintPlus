import React from 'react';
import { Controller } from 'react-hook-form';
import { DatePicker, Form, Input } from 'antd';
import dayjs from 'dayjs';
import EntitySelect from './EntitySelect';

/** ველის ჩარჩო (სათაური + შეცდომა) – React Hook Form-ის გარეთ არსებული ველებისთვისაც */
export const FieldBlock = ({ label, error, required, extra, htmlFor, children }) => (
    <Form.Item
        label={label}
        htmlFor={htmlFor}
        required={required}
        extra={extra}
        validateStatus={error ? 'error' : undefined}
        help={error || undefined}
    >
        {children}
    </Form.Item>
);

const isRequired = (rules) => Boolean(rules?.required);

/** ტექსტური ველი. onValue – მნიშვნელობის ცვლილებისას დამატებითი ქმედება (მაგ. slug-ის გენერაცია) */
export const TextField = ({ control, name, label, rules, placeholder, multiline, password, onValue, id = `field-${name}`, ...inputProps }) => (
    <Controller
        control={control}
        name={name}
        rules={rules}
        defaultValue=""
        render={({ field, fieldState }) => {
            const Component = multiline ? Input.TextArea : password ? Input.Password : Input;
            return (
                <FieldBlock
                    label={label}
                    htmlFor={id}
                    required={isRequired(rules)}
                    error={fieldState.error && (fieldState.error.message || 'მნიშვნელობა არასწორია')}
                >
                    <Component
                        {...(multiline ? { autoSize: { minRows: 3, maxRows: 10 } } : {})}
                        {...inputProps}
                        id={id}
                        ref={field.ref}
                        name={field.name}
                        value={field.value ?? ''}
                        placeholder={placeholder ?? (typeof label === 'string' ? label : undefined)}
                        onBlur={field.onBlur}
                        onChange={(e) => {
                            field.onChange(e.target.value);
                            onValue?.(e.target.value);
                        }}
                    />
                </FieldBlock>
            );
        }}
    />
);

/** თარიღის ველი – ფორმაში ინახავს YYYY-MM-DD სტრიქონს */
export const DateField = ({ control, name, label, rules }) => (
    <Controller
        control={control}
        name={name}
        rules={rules}
        defaultValue=""
        render={({ field, fieldState }) => {
            const parsed = field.value ? dayjs(field.value) : null;
            return (
                <FieldBlock
                    label={label}
                    htmlFor={`field-${name}`}
                    required={isRequired(rules)}
                    error={fieldState.error && (fieldState.error.message || 'მიუთითეთ თარიღი')}
                >
                    <DatePicker
                        id={`field-${name}`}
                        ref={field.ref}
                        style={{ width: '100%' }}
                        format="DD/MM/YYYY"
                        value={parsed?.isValid() ? parsed : null}
                        onBlur={field.onBlur}
                        onChange={(value) => field.onChange(value ? value.format('YYYY-MM-DD') : '')}
                        // Enter თარიღს ადასტურებს და ფორმას არ აგზავნის
                        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                    />
                </FieldBlock>
            );
        }}
    />
);


/** ასარჩევი ველი – options: [{ value, label }] */
export const SelectField = ({ control, name, label, rules, options, placeholder, ...rest }) => (
    <Controller
        control={control}
        name={name}
        rules={rules}
        defaultValue=""
        render={({ field, fieldState }) => (
            <FieldBlock
                label={label}
                htmlFor={`field-${name}`}
                required={isRequired(rules)}
                error={fieldState.error && (fieldState.error.message || 'აირჩიეთ მნიშვნელობა')}
            >
                <EntitySelect
                    {...rest}
                    id={`field-${name}`}
                    ref={field.ref}
                    placeholder={placeholder}
                    value={field.value}
                    options={options}
                    onBlur={field.onBlur}
                    onChange={(value) => field.onChange(value ?? '')}
                />
            </FieldBlock>
        )}
    />
);

/** გამოიყენება ყველა ფორმაში, სადაც სახელი და ბმულია */
export const requiredName = {
    required: 'სახელის შეყვანა აუცილებელია',
    minLength: { value: 1, message: 'გთხოვთ სრულად შეიყვანეთ სახელი' },
};
export const requiredSlug = { required: 'ბმულის მითითება აუცილებელია' };
