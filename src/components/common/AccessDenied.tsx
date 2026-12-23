import React from 'react';
import { IconLockAccess } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import Button from './Button';

interface AccessDeniedProps {
    title?: string;
    message?: string;
    actionLabel?: string;
    onAction?: () => void;
    icon?: React.ReactNode;
    className?: string;
    compact?: boolean;
}

const AccessDenied: React.FC<AccessDeniedProps> = ({
    title,
    message,
    actionLabel,
    onAction,
    icon,
    className = '',
    compact = false,
}) => {
    const { t } = useTranslation();
    return (
        <div
            className={`
                flex flex-col items-center justify-center
                text-center
                ${compact ? 'py-6' : 'min-h-[300px] px-4 py-12'}
                ${className}
            `}
        >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400">
                {icon ?? <IconLockAccess size={24} />}
            </div>
            <div className='space-y-2'>
                <h1 className="text-xl font-semibold text-zinc-950 sm:text-xl/8 dark:text-white">
                    {title ?? t('tenant.access_denied')}
                </h1>

                <p className="max-w-md text-sm text-gray-600 dark:text-gray-400">
                    {message ?? t('tenant.unauthorized')}
                </p>
            </div>

            {actionLabel && onAction && (
                <div className="mt-5">
                    <Button
                        label={actionLabel}
                        variant="secondary"
                        rounded="lg"
                        onClick={onAction}
                    />
                </div>
            )}
        </div>
    );
};

export default AccessDenied;