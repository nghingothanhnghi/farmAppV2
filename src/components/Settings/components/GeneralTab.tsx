// src/components/Settings/components/GeneralTab.tsx

import React from 'react';
import { useTranslation } from 'react-i18next';
import DropdownButton from '../../common/DropdownButton';
import { useTheme } from "../../../hooks/useTheme";
import { useLanguage } from '../../../hooks/useLanguage';
import ContentList from '../../common/contentList/ContentList';
import ContentListItem from '../../common/contentList/ContentListItem';
import ListItemText from '../../common/contentList/ListItemText';

const GeneralTab: React.FC = () => {
    const { t } = useTranslation();
    const { language, changeLanguage } = useLanguage()
    const { theme, setTheme } = useTheme();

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
            <div className="mb-11">
                <h3 className="text-lg font-semibold">{t("general_settings.title")}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("general_settings.description")}</p>
            </div>
            <ContentList>
                <ContentListItem
                    left={
                        <ListItemText
                            title={t('select.language.label')}
                            description={t('select.language.helper')}
                        />
                    }
                    right={
                        <DropdownButton
                            label={
                                languageItems.find(
                                    (item) => item.value === language
                                )?.label || t('select.language.placeholder')
                            }
                            items={languageItems}
                            onSelect={(item) => changeLanguage(item.value)}
                            size="sm"
                            className="bg-transparent md:w-auto"
                        />
                    }
                />

                <ContentListItem
                    left={
                        <ListItemText
                            title={t('select.theme.label')}
                            description={t('select.theme.message')}
                        />
                    }
                    right={
                        <DropdownButton
                            label={
                                themeItems.find(
                                    (item) => item.value === theme
                                )?.label || t('select')
                            }
                            items={themeItems}
                            onSelect={(item) =>
                                setTheme(item.value as 'light' | 'dark' | 'system')
                            }
                            size="sm"
                            className="bg-transparent md:w-auto"
                        />
                    }
                />
            </ContentList>
        </div>
    );
};

export default GeneralTab;
