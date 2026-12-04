// src/components/common/ButtonResponsiveDropdown.tsx
import React, { useLayoutEffect, useRef, useState } from 'react';
import { IconDots } from '@tabler/icons-react';
import Button from './Button';

interface ActionItem {
    id: string;
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'dark';
    disabled?: boolean;
}

interface Props {
    actions: ActionItem[];
    size?: 'xs' | 'sm' | 'md';
    gap?: number;
}

const ButtonResponsiveDropdown: React.FC<Props> = ({
    actions,
    size = 'sm',
    gap = 8,
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const measureRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const menuMeasureRef = useRef<HTMLSpanElement>(null);

    const [visibleCount, setVisibleCount] = useState(actions.length);
    const [menuOpen, setMenuOpen] = useState(false);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const calculate = () => {
            const availableWidth = container.getBoundingClientRect().width;

            const widths = actions.map((_, index) => {
                return measureRefs.current[index]?.getBoundingClientRect().width ?? 0;
            });

            const menuWidth =
                menuMeasureRef.current?.getBoundingClientRect().width ?? 40;

            let bestCount = 0;

            for (let count = actions.length; count >= 0; count--) {
                const buttonsWidth = widths
                    .slice(0, count)
                    .reduce((total, width) => total + width, 0);

                const totalWidth =
                    buttonsWidth +
                    Math.max(0, count - 1) * gap +
                    (count < actions.length
                        ? menuWidth + (count > 0 ? gap : 0)
                        : 0);

                if (totalWidth <= availableWidth) {
                    bestCount = count;
                    break;
                }
            }

            setVisibleCount((previous) =>
                previous === bestCount ? previous : bestCount
            );
        };

        calculate();

        const observer = new ResizeObserver(calculate);
        observer.observe(container);

        return () => observer.disconnect();
    }, [actions, gap, size]);

    const visibleActions = actions.slice(0, visibleCount);
    const overflowActions = actions.slice(visibleCount);

    const renderButton = (action: ActionItem) => (
        <Button
            key={action.id}
            label={action.label}
            icon={action.icon}
            variant={action.variant ?? 'secondary'}
            size={size}
            rounded="lg"
            disabled={action.disabled}
            onClick={action.onClick}
            className="whitespace-nowrap shrink-0"
        />
    );

    return (
        <div
            ref={containerRef}
            className="relative flex w-full min-w-0 items-center"
            style={{ gap }}
        >
            {visibleActions.map(renderButton)}

            {overflowActions.length > 0 && (
                <div className="relative shrink-0">
                    <Button
                        icon={<IconDots size={20} />}
                        iconOnly
                        variant="secondary"
                        size={size}
                        rounded="lg"
                        aria-label="More actions"
                        onClick={() => setMenuOpen((open) => !open)}
                    />

                    {menuOpen && (
                        <>
                            <button
                                type="button"
                                aria-label="Close actions menu"
                                className="fixed inset-0 z-40 cursor-default"
                                onClick={() => setMenuOpen(false)}
                            />

                            <div className="absolute right-0 top-full z-50 mt-2 min-w-44 overflow-hidden rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                                {overflowActions.map((action) => (
                                    <button
                                        key={action.id}
                                        type="button"
                                        disabled={action.disabled}
                                        onClick={() => {
                                            setMenuOpen(false);
                                            action.onClick();
                                        }}
                                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-700"
                                    >
                                        {action.icon && (
                                            <span className="shrink-0">{action.icon}</span>
                                        )}
                                        <span>{action.label}</span>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Hidden measurement elements */}
            <div
                aria-hidden="true"
                className="pointer-events-none invisible absolute left-0 top-0 flex w-max items-center"
                style={{ gap }}
            >
                {actions.map((action, index) => (
                    <span
                        key={action.id}
                        ref={(element) => {
                            measureRefs.current[index] = element;
                        }}
                        className="inline-flex w-max shrink-0"
                    >
                        {renderButton(action)}
                    </span>
                ))}

                <span ref={menuMeasureRef} className="inline-flex w-max shrink-0">
                    <Button
                        icon={<IconDots size={20} />}
                        iconOnly
                        variant="secondary"
                        size={size}
                        rounded="lg"
                    />
                </span>
            </div>
        </div>
    );
};

export default ButtonResponsiveDropdown;
