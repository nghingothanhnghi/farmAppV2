// src/components/common/Tabs.tsx
import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { useSearchParams } from 'react-router';
import { motion } from 'framer-motion';

interface Tab {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  content?: React.ReactNode;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  className?: string;
  variant?: 'underline' | 'pill';
  equalWidth?: boolean;
  disabled?: boolean;
  syncWithUrl?: boolean;
  rightActions?: React.ReactNode;
}

const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onTabChange,
  className = '',
  variant = 'underline',
  equalWidth = true,
  disabled = false,
  syncWithUrl = true,
  rightActions,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicatorProps, setIndicatorProps] = useState({
    left: 0,
    width: 0,
  });
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (!syncWithUrl) return;

    const tabFromUrl = searchParams.get('tab');

    if (
      tabFromUrl &&
      tabs.some((tab) => tab.id === tabFromUrl) &&
      tabFromUrl !== activeTab
    ) {
      onTabChange(tabFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncWithUrl]);

  useEffect(() => {
    if (!syncWithUrl) return;
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      newParams.set('tab', activeTab);
      return newParams;
    });
  }, [activeTab, setSearchParams, syncWithUrl]);

  useLayoutEffect(() => {
    if (!containerRef.current) return;

    const activeButton = containerRef.current.querySelector<HTMLButtonElement>(
      `button[data-id="${activeTab}"]`
    );

    if (activeButton) {
      setIndicatorProps({
        left: activeButton.offsetLeft,
        width: activeButton.offsetWidth,
      });
    }
  }, [activeTab, tabs, variant]);

  const isPill = variant === 'pill';

  return (
    <>
      <div className={`flex items-center justify-between gap-3 ${className}`}>
        <nav
          ref={containerRef}
          // className={`relative flex min-w-0 items-center ${isPill
          //   ? 'w-full gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800'
          //   : 'gap-8 border-b border-gray-200 dark:border-white/5'
          //   }`}
          className={`relative flex min-w-0 items-center ${isPill
            ? `${equalWidth ? 'w-full' : 'w-fit'} gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800`
            : 'gap-8 border-b border-gray-200 dark:border-white/5'
            }`}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              data-id={tab.id}
              type="button"
              disabled={disabled}
              onClick={() => onTabChange(tab.id)}
              className={`
                relative z-10 flex ${equalWidth ? 'flex-1' : 'flex-none'} cursor-pointer items-center justify-center
                gap-2 whitespace-nowrap font-medium text-sm
                transition-colors duration-200 focus:outline-none
                disabled:cursor-not-allowed disabled:opacity-50
                ${isPill
                  ? `rounded-lg px-4 py-2 ${activeTab === tab.id
                    ? 'text-orange-700 dark:text-orange-300'
                    : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100'
                  }`
                  : `px-1 py-2 ${activeTab === tab.id
                    ? 'text-orange-600 dark:text-gray-100'
                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                  }`
                }
              `}
            >
              {tab.icon && <span className="flex-shrink-0">{tab.icon}</span>}
              {tab.label}
            </button>
          ))}

          <motion.div
            className={
              isPill
                ? 'absolute inset-y-1 rounded-lg bg-white shadow-sm dark:bg-gray-700'
                : 'absolute bottom-0 h-0.5 rounded-full bg-orange-600'
            }
            animate={{
              left: indicatorProps.left,
              width: indicatorProps.width,
            }}
            transition={{
              type: 'spring',
              stiffness: 350,
              damping: 30,
            }}
          />
        </nav>
        {rightActions && (
          <div className="flex shrink-0 items-center gap-2">
            {rightActions}
          </div>
        )}
      </div>
      {tabs.find((tab) => tab.id === activeTab)?.content != null && (
        <div className="mt-4">
          {tabs.find((tab) => tab.id === activeTab)?.content}
        </div>
      )}
    </>
  );
};

export default Tabs;

