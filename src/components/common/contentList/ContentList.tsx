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
                ${divided ? 'divide-y divide-gray-200 dark:divide-gray-700' : ''}
                ${className}
            `}
        >
            {children}
        </ul>
    );
};

export default ContentList;