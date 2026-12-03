
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IconCheck } from '@tabler/icons-react';

export interface VerticalSelectorOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  rightContent?: React.ReactNode;
  disabled?: boolean;
}

interface BaseProps<T extends string | number> {
  options: VerticalSelectorOption<T>[];
  className?: string;
  itemClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
  disabled?: boolean;
  showIndicator?: boolean;
  hoverScale?: number;
  tapScale?: number;
  maxHeight?: number | string;
  gap?: number;
  emptyContent?: React.ReactNode;
}

type SingleSelection<T extends string | number> = {
  selectionMode?: 'single';
  value: T | null;
  onChange: (value: T) => void;
};

type MultipleSelection<T extends string | number> = {
  selectionMode: 'multiple';
  value: T[];
  onChange: (value: T[]) => void;
};

type VerticalSelectorProps<T extends string | number> =
  BaseProps<T> &
  (SingleSelection<T> | MultipleSelection<T>);

const VerticalSelector = <T extends string | number,>(
  props: VerticalSelectorProps<T>
) => {
  const {
    options,
    className = '',
    itemClassName = '',
    activeClassName = '',
    inactiveClassName = '',
    disabled = false,
    showIndicator = true,
    hoverScale = 1.015,
    tapScale = 0.98,
    maxHeight,
    gap = 2,
    emptyContent,
  } = props;

  const isMultiple = props.selectionMode === 'multiple';

  const selectedValues: T[] = isMultiple
    ? props.value
    : props.value === null
      ? []
      : [props.value];

  const handleSelect = (optionValue: T) => {
    if (disabled) return;

    const option = options.find((item) => item.value === optionValue);
    if (!option || option.disabled) return;

    if (props.selectionMode === 'multiple') {
      const nextValue = props.value.includes(optionValue)
        ? props.value.filter((item) => item !== optionValue)
        : [...props.value, optionValue];

      props.onChange(nextValue);
    } else {
      if (props.value !== optionValue) {
        props.onChange(optionValue);
      }
    }
  };

  return (
    <div
      className={`flex flex-col ${className}`}
      style={{
        gap: `${gap * 4}px`,
        maxHeight,
        overflowY: maxHeight ? 'auto' : undefined,
      }}
    >
      {options.length === 0 ? (
        emptyContent ?? null
      ) : (
        <AnimatePresence initial={false}>
          {options.map((option) => {
            const active = selectedValues.includes(option.value);
            const isDisabled = disabled || !!option.disabled;

            return (
              <motion.button
                key={option.value}
                type="button"
                layout
                disabled={isDisabled}
                aria-pressed={active}
                onClick={() => handleSelect(option.value)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                whileHover={
                  !isDisabled ? { scale: hoverScale } : undefined
                }
                whileTap={
                  !isDisabled ? { scale: tapScale } : undefined
                }
                transition={{
                  type: 'spring',
                  stiffness: 400,
                  damping: 28,
                  layout: {
                    duration: 0.25,
                  },
                }}
                className={`
                  group relative flex w-full min-w-0
                  items-center gap-3 rounded-xl border
                  p-3 text-left
                  cursor-pointer
                  transition-colors duration-200
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-blue-500
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                  ${active
                    ? `border-blue-500 bg-blue-50
                       dark:bg-blue-950/40
                       ${activeClassName}`
                    : `border-gray-200 bg-white
                       hover:bg-gray-50
                       dark:border-white/10
                       dark:bg-gray-800/80
                       dark:hover:bg-gray-700/70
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

                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {option.label}
                  </span>

                  {option.description && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {option.description}
                    </span>
                  )}
                </span>

                {option.rightContent && (
                  <span className="shrink-0">
                    {option.rightContent}
                  </span>
                )}

                {showIndicator && (
                  <motion.span
                    layout
                    className={`
                      flex size-5 shrink-0 items-center
                      justify-center rounded-full border
                      transition-colors duration-200
                      ${active
                        ? 'border-blue-500 bg-blue-500 text-white'
                        : 'border-gray-300 text-transparent dark:border-gray-600'
                      }
                    `}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {active && (
                        <motion.span
                          key="check"
                          initial={{ scale: 0, rotate: -45 }}
                          animate={{ scale: 1, rotate: 0 }}
                          exit={{ scale: 0, rotate: 45 }}
                          transition={{ duration: 0.18 }}
                        >
                          <IconCheck size={13} stroke={3} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </AnimatePresence>
      )}
    </div>
  );
};

export default VerticalSelector;
