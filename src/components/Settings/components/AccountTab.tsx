// src/components/Settings/components/AccountTab.tsx

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/authContext';
import { FormInput } from '../../common/Form';
import ContentList from '../../common/contentList/ContentList';
import ContentListItem from '../../common/contentList/ContentListItem';
import ListItemText from '../../common/contentList/ListItemText';

const AccountTab: React.FC = () => {
    const { t } = useTranslation();
    const { user: authUser } = useAuth();
    const user = {
        username: authUser?.username ?? '',
        email: authUser?.email ?? '',
    };

    const [password, setPassword] = useState('');

    return (
        <div className="space-y-4">
            <div className="mb-11">
                <h3 className="text-lg font-semibold">{t("account_settings.title")}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("account_settings.description")}</p>
            </div>

            <ContentList>
                <ContentListItem
                    left={
                        <ListItemText
                            title={t("input.username.label")}
                            description={t("input.username.helper")}
                        />
                    }
                    right={
                        <FormInput
                            type="text"
                            id="username"
                            value={user.username}
                            onChange={() => { }}
                            required
                            disabled
                        />
                    }
                />

                <ContentListItem
                    left={
                        <ListItemText
                            title={t("input.email.label")}
                            description={t("input.email.helper")}
                        />
                    }
                    right={
                        <FormInput
                            type="text"
                            id="email"
                            value={user.email}
                            onChange={() => { }}
                            required
                            disabled
                        />
                    }
                />

                <ContentListItem
                    left={
                        <ListItemText
                            title={t("input.password.label")}
                            description={t("input.password.helper")}
                        />
                    }
                    right={
                        <FormInput
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            disabled
                        />
                    }
                />
            </ContentList>
        </div>
    );
};

export default AccountTab;
