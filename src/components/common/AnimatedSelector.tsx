
import React from 'react';
import { motion } from 'framer-motion';

export interface AnimatedSelectorOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface AnimatedSelectorProps<T extends string | number> {
  options: AnimatedSelectorOption<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  disabled?: boolean;
  className?: string;
  itemClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
  scale?: number;
  layout?: 'grid' | 'flex';
}

const AnimatedSelector = <T extends string | number,>({
  options,
  value,
  onChange,
  columns = 2,
  disabled = false,
  className = '',
  itemClassName = '',
  activeClassName = '',
  inactiveClassName = '',
  scale = 1.03,
  layout = 'grid',
}: AnimatedSelectorProps<T>) => {
  const gridColumns: Record<number, string> = {
    1: 'grid-cols-1',
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
    5: 'grid-cols-5',
    6: 'grid-cols-6',
  };

  return (
    <div
      className={`
        ${layout === 'grid'
          ? `grid ${gridColumns[columns]}`
          : 'flex flex-wrap'
        }
        gap-2
        ${className}
      `}
    >
      {options.map((option) => {
        const active = value === option.value;
        const isDisabled = disabled || option.disabled;

        return (
          <motion.button
            key={option.value}
            type="button"
            disabled={isDisabled}
            onClick={() => onChange(option.value)}
            whileHover={!isDisabled ? { scale } : undefined}
            whileTap={!isDisabled ? { scale: 0.96 } : undefined}
            transition={{
              type: 'spring',
              stiffness: 400,
              damping: 25,
            }}
            className={`
              relative flex min-w-0 items-center justify-center gap-2
              rounded-lg border px-3 py-2
              cursor-pointer
              text-sm font-medium
              transition-colors duration-200
              focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-blue-500
              disabled:cursor-not-allowed disabled:opacity-50
              ${active
                ? `border-blue-500 bg-blue-50 text-blue-700
                   dark:bg-blue-950/40 dark:text-blue-200
                   ${activeClassName}`
                : `border-gray-200 bg-white text-gray-700
                   hover:bg-gray-50
                   dark:border-white/10 dark:bg-gray-900
                   dark:text-gray-200 dark:hover:bg-white/5
                   ${inactiveClassName}`
              }
              ${itemClassName}
            `}
          >
            {option.icon && (
              <span className="flex shrink-0 items-center">
                {option.icon}
              </span>
            )}

            <span className="min-w-0">
              {option.label}
              {option.description && (
                <span className="block text-xs font-normal opacity-70">
                  {option.description}
                </span>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};

export default AnimatedSelector;
