// src/components/common/contentList/ListItemText.tsx
import React from 'react';

interface ListItemTextProps {
    title: React.ReactNode;
    description?: React.ReactNode;
    className?: string;
}

const ListItemText: React.FC<ListItemTextProps> = ({
    title,
    description,
    className = 'space-y-0.5',
}) => {
    return (
        <div className={className}>
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {title}
            </p>

            {description != null && (
                <p className="text-xs leading-4 text-gray-600 dark:text-gray-400">
                    {description}
                </p>
            )}
        </div>
    );
};

export default ListItemText;