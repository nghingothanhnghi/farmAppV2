// src/components/common/contentList/ContentList.tsx
import React from 'react';

interface ContentListProps {
    children: React.ReactNode;
    className?: string;
    divided?: boolean;
}

const ContentList: React.FC<ContentListProps> = ({
    children,
    className = '',
    divided = true,
}) => {
    return (
        <ul
            className={`
                ${divided ? 'divide-y divide-gray-200 dark:divide-white/5' : ''}
                ${!divided ? '[&>li]:py-0 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0' : ''}
                ${className}
            `}
        >
            {children}
        </ul>
    );
};

export default ContentList;