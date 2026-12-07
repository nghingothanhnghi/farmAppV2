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

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLButtonElement>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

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

  // useLayoutEffect(() => {
  //   if (!containerRef.current) return;

  //   const activeButton = containerRef.current.querySelector<HTMLButtonElement>(
  //     `button[data-id="${activeTab}"]`
  //   );

  //   if (activeButton) {
  //     setIndicatorProps({
  //       left: activeButton.offsetLeft,
  //       width: activeButton.offsetWidth,
  //     });
  //   }
  // }, [activeTab, tabs, variant]);

  useLayoutEffect(() => {
    const nav = containerRef.current;
    if (!nav) return;

    const updateIndicator = () => {
      const activeButton = nav.querySelector<HTMLButtonElement>(
        `button[data-id="${activeTab}"]`
      );

      if (activeButton) {
        setIndicatorProps({
          left: activeButton.offsetLeft,
          width: activeButton.offsetWidth,
        });
      }
    };

    updateIndicator();

    const observer = new ResizeObserver(updateIndicator);
    observer.observe(nav);

    return () => observer.disconnect();
  }, [activeTab, tabs, variant]);

  useEffect(() => {
    const element = scrollContainerRef.current;
    const nav = containerRef.current;

    if (!element || !nav) return;

    const updateScrollState = () => {
      const { scrollLeft, scrollWidth, clientWidth } = element;
      const hasOverflow = scrollWidth > clientWidth + 1;

      setCanScrollLeft(hasOverflow && scrollLeft > 1);
      setCanScrollRight(
        hasOverflow && scrollLeft + clientWidth < scrollWidth - 1
      );
    };

    updateScrollState();

    element.addEventListener('scroll', updateScrollState, {
      passive: true,
    });

    const observer = new ResizeObserver(updateScrollState);
    observer.observe(element);
    observer.observe(nav);

    return () => {
      element.removeEventListener('scroll', updateScrollState);
      observer.disconnect();
    };
  }, [tabs]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeButton = activeTabRef.current;

    if (!container || !activeButton) return;

    const buttonLeft = activeButton.offsetLeft;
    const buttonRight = buttonLeft + activeButton.offsetWidth;

    const visibleLeft = container.scrollLeft;
    const visibleRight = visibleLeft + container.clientWidth;

    if (buttonLeft < visibleLeft) {
      container.scrollTo({
        left: buttonLeft,
        behavior: 'smooth',
      });
    } else if (buttonRight > visibleRight) {
      container.scrollTo({
        left: buttonRight - container.clientWidth,
        behavior: 'smooth',
      });
    }
  }, [activeTab]);

  const isPill = variant === 'pill';

  return (
    <>
      <div className={`flex items-center justify-between gap-3 ${className}`}>
        <div className="relative min-w-0 flex-1">
          {/* Scrollable tabs */}
          <div
            ref={scrollContainerRef}
            className="overflow-x-auto scrollbar-hide scroll-smooth"
          >
            <nav
              ref={containerRef}
              // className={`relative flex min-w-0 items-center ${isPill
              //   ? `${equalWidth ? 'w-full' : 'w-fit'} gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800`
              //   : 'gap-8 border-b border-gray-200 dark:border-white/5'
              //   }`}
              className={`relative flex w-max min-w-full items-center ${isPill
                  ? 'gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800'
                  : 'gap-8 border-b border-gray-200 px-3 dark:border-white/5'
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
                  ref={activeTab === tab.id ? activeTabRef : undefined}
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
          </div>
          {/* Left gradient */}
          <div
            className={`
        pointer-events-none absolute inset-y-0 left-0 z-20 w-6
        bg-gradient-to-r
        transition-opacity duration-200
        ${isPill
                ? 'from-gray-100 dark:from-gray-800'
                : 'from-white dark:from-gray-900'
              }
        to-transparent
        ${canScrollLeft ? 'opacity-100' : 'opacity-0'}
      `}
          />

          {/* Right gradient */}
          <div
            className={`
        pointer-events-none absolute inset-y-0 right-0 z-20 w-6
        bg-gradient-to-l
        transition-opacity duration-200
        ${isPill
                ? 'from-gray-100 dark:from-gray-800'
                : 'from-white dark:from-gray-900'
              }
        to-transparent
        ${canScrollRight ? 'opacity-100' : 'opacity-0'}
      `}
          />
        </div>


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

