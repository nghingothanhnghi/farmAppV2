// src/components/Settings/components/GeneralTab.tsx

import React from 'react';
import { FormGroup, FormLabel, FormInput } from '../../common/Form';
import { useTranslation } from 'react-i18next';
import DropdownButton from '../../common/DropdownButton';
import { useTheme } from "../../../hooks/useTheme";
import { useLanguage } from '../../../hooks/useLanguage';
import { useAuth } from '../../../contexts/authContext';

const GeneralTab: React.FC = () => {
    const { t } = useTranslation();
    const { language, changeLanguage } = useLanguage()
    const { theme, setTheme } = useTheme();
    const { user } = useAuth();

    const profileFields = [
        { id: 'username', label: 'Username', hint: 'Your unique handle on App', value: user?.username },
        { id: 'email', label: 'Email', hint: 'The email address linked to your account', value: user?.email },
        { id: 'phone', label: 'Phone', hint: 'The phone number linked to your account', value: user?.phoneNumber },
    ];

    const languageItems = [
        { label: t('language.english'), value: 'en' },
        { label: t('language.vietnamese'), value: 'vi' },
    ];

    const themeItems = [
        { label: t('select.theme.options.light'), value: 'light' },
        { label: t('select.theme.options.dark'), value: 'dark' },
        // { label: t('select.theme.options.system_default'), value: 'system' },
    ];
    return (
        <div className="space-y-4">
            <div className="mb-7">
                <h3 className="text-lg font-semibold">General Settings</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Review your general preferences below.</p>
            </div>
            {profileFields.map((field) => (
                <React.Fragment key={field.id}>
                    <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
                        <div className='space-y-1'>
                            <FormLabel htmlFor={field.id}>{field.label}</FormLabel>
                            <p className="text-[11px] text-gray-400">{field.hint}</p>
                        </div>
                        <div>
                            <FormInput
                                type="text"
                                id={field.id}
                                value={field.value ?? ''}
                                onChange={() => { }}
                                disabled
                            />
                        </div>
                    </FormGroup>
                    <hr role="presentation" className="my-5 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
                </React.Fragment>
            ))}
            <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
                <div className='space-y-1'>
                    <FormLabel htmlFor="language">{t('language.label')}</FormLabel>
                    <p className="text-[11px] text-gray-400"> Choose your preferred language.</p>
                </div>
                <div className="flex justify-end">
                    <DropdownButton
                        label={languageItems.find((item) => item.value === language)?.label || t('select')}
                        items={languageItems}
                        onSelect={(item) => changeLanguage(item.value)}
                        size="sm"
                        className=" md:w-auto bg-transparent"
                    />
                </div>
            </FormGroup>
            <hr role="presentation" className="my-5 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
            <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
                <div className='space-y-1'>
                    <FormLabel htmlFor="theme">{t("select.theme.label")}</FormLabel>
                    <p className="text-[11px] text-gray-400">{t("select.theme.message")}</p>
                </div>
                <div className="flex justify-end">
                    <DropdownButton
                        label={themeItems.find((item) => item.value === theme)?.label || 'Select'}
                        items={themeItems}
                        onSelect={(item) => setTheme(item.value as "light" | "dark" | "system")}
                        size="sm"
                        className=" md:w-auto bg-transparent"
                    />
                </div>
            </FormGroup>
        </div>
    );
};

export default GeneralTab;
