import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import Form, { FormGroup, FormLabel, FormInput, FormActions } from '../common/Form';
import { IconCheck, IconX, IconEye, IconEyeOff } from '@tabler/icons-react';
import * as Yup from 'yup';
import { registerSchema, getPasswordChecks } from '../../validation/authValidation';
import { createUser } from '../../services/userService';
import { useAlert } from '../../contexts/alertContext';
import useToggle from '../../hooks/useToggle';
import Button from '../common/Button';
import PageTitle from '../common/PageTitle';
import OAuthButtons from './OAuthButtons';
import { parseApiErrors } from '../../utils/errorUtils';

const SignUpPage: React.FC = () => {
    const { t } = useTranslation();
    const { setAlert } = useAlert();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        tenant_name: '',
        username: '',
        password: '',
        email: '',
        phone_number: '',
        first_name: '',
        last_name: '',
    });

    const [password, setPassword] = useState('');
    const { value: showPassword, toggle: togglePassword } = useToggle();
    const passwordChecks = getPasswordChecks(password);


    const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
    const [loading, setLoading] = useState(false);

    const fields: [name: string, label: string, type: string, required: boolean][] = [
        // The signer becomes the admin of this new tenant (sent as `tenant_name`).
        ['tenant_name', t('tenant.signup.tenant_name'), 'text', true],
        ['username', t('tenant.signup.username'), 'text', true],
        ['password', t('tenant.signup.password'), 'password', true],
        ['email', t('tenant.signup.email'), 'email', true],
        ['phone_number', t('tenant.signup.phone_number'), 'text', false],
        ['first_name', t('tenant.signup.first_name'), 'text', false],
        ['last_name', t('tenant.signup.last_name'), 'text', false],
    ];


    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (name === 'password') setPassword(value);
    };

    // ✅ clear all form fields
    const clearForm = () => {
        setFormData({
            tenant_name: '',
            username: '',
            password: '',
            email: '',
            phone_number: '',
            first_name: '',
            last_name: '',
        });
        setPassword('');
        setFieldErrors({});
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await registerSchema.validate(formData, { abortEarly: false });
            setFieldErrors({});
            await createUser(formData);
            setAlert({
                message: t('tenant.signup.success'),
                type: 'success',
            });
            navigate('/'); // Redirect after success
        } catch (err: any) {
            if (err instanceof Yup.ValidationError) {
                const errors: { [key: string]: string } = {};
                err.inner.forEach((validationError) => {
                    if (validationError.path) {
                        errors[validationError.path] = validationError.message;
                    }
                });
                setFieldErrors(errors);
            } else {
                // 422 -> field errors under the inputs; anything else -> the server text in an alert.
                const parsed = parseApiErrors(err);
                const fieldOnly = { ...parsed.fieldErrors };
                delete fieldOnly.general;
                setFieldErrors(fieldOnly);
                setAlert({
                    message: err?.response ? parsed.message : t('tenant.errors.save_failed'),
                    type: 'error',
                });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 bg-mesh transition-colors duration-300">
            <div className="w-full max-w-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl rounded-2xl p-6 sm:p-10 transition-colors duration-300">
                <PageTitle
                    title={t('tenant.signup.title')}
                />
                <Form onSubmit={handleSubmit} className="max-w-xl mx-auto">
                    <div className="space-y-2">
                        {fields.map(([name, label, type, required]) => (
                            <FormGroup key={name} className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <FormLabel htmlFor={name} className="text-gray-700 dark:text-gray-300">
                                        {label}
                                    </FormLabel>
                                </div>
                                <div>
                                    {/* 👇 Password field with show/hide toggle */}
                                    {name === 'password' ? (
                                        <div className="relative">
                                            <FormInput
                                                id={name}
                                                name={name}
                                                type={showPassword ? 'text' : 'password'}
                                                value={formData.password}
                                                onChange={handleChange}
                                                required={required}
                                            />

                                            <Button
                                                onClick={togglePassword}
                                                variant="link"
                                                icon={showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                                                iconOnly
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-800"
                                                size='sm'
                                                rounded='full'
                                            />
                                        </div>
                                    ) : (
                                        <FormInput
                                            id={name}
                                            name={name}
                                            type={type}
                                            value={formData[name as keyof typeof formData]}
                                            onChange={handleChange}
                                            required={required}
                                        />
                                    )}

                                    {fieldErrors[name] && (
                                        <p className="text-red-500 text-xs mt-1">{t(fieldErrors[name], { defaultValue: fieldErrors[name] })}</p>
                                    )}

                                    {/* ✅ Password strength checklist */}
                                    {name === 'password' && password && (
                                        <ul className="my-3 space-y-1 text-sm">
                                            {passwordChecks.map((check, index) => (
                                                <li key={index} className="flex items-center gap-2">
                                                    {check.valid ? (
                                                        <IconCheck className="text-green-500 w-4 h-4" />
                                                    ) : (
                                                        <IconX className="text-gray-400 w-4 h-4" />
                                                    )}
                                                    <span
                                                        className={`${check.valid
                                                            ? 'text-green-600 dark:text-green-400'
                                                            : 'text-gray-600 dark:text-gray-400'
                                                            }`}
                                                    >
                                                        {check.label}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </FormGroup>
                        ))}
                    </div>
                    <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>



                    <FormActions className='lg:static fixed bottom-0 left-0 right-0 p-4 lg:pl-4 lg:pr-0 bg-white dark:bg-gray-900 grid grid-cols-1 md:grid-cols-2 lg:flex lg:justify-end gap-4'>
                        <Button
                            type="submit"
                            label={loading ? t('tenant.signup.creating') : t('tenant.signup.submit')}
                            disabled={loading}
                            variant="primary"
                            className="w-full md:w-auto"
                            fullWidth={true}
                            rounded='lg'
                        />
                        <Button
                            type="button"
                            label={t('tenant.signup.clear')}
                            onClick={clearForm}
                            disabled={loading}
                            variant="secondary"
                            className="w-full md:w-auto"
                            fullWidth={true}
                            rounded='lg'
                        />
                    </FormActions>
                    <OAuthButtons className="mb-8" />
                </Form>
            </div>
        </div>
    );
};

export default SignUpPage;
