// src/components/common/contentList/ContentListItem.tsx
import React from 'react';

interface ContentListItemProps {
    left: React.ReactNode;
    right?: React.ReactNode;
    className?: string;
    leftClassName?: string;
    rightClassName?: string;
}

const ContentListItem: React.FC<ContentListItemProps> = ({
    left,
    right,
    className = '',
    leftClassName = '',
    rightClassName = '',
}) => {
    return (
        <li
            className={`
                flex items-center justify-between gap-4
                py-4 first:pt-0 last:pb-0
                ${className}
            `}
        >
            <div className={`min-w-0 flex-1 ${leftClassName}`}>
                {left}
            </div>

            {right != null && (
                <div className={`min-w-0 text-right ${rightClassName}`}>
                    {right}
                </div>
            )}
        </li>
    );
};

export default ContentListItem;