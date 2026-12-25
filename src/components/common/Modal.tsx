import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { ModalProps } from '../../models/interfaces/Modal';
import { IconX } from '@tabler/icons-react';
import ReactDOM from 'react-dom';
import Button from './Button';

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  content,
  actions,
  size = 'medium',
  fullWidth = false,
  fullHeight = false,
  position = 'center',
  variant = 'default',
  sidebarTabs = [],
  activeTab,
  onTabChange,
  showCloseButton = true,
}) => {

  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsAnimating(true);
    } else {
      setTimeout(() => setIsAnimating(false), 300); // Wait for animation before removing from DOM
    }
  }, [isOpen]);

  // If the modal is not open, return null (don't render anything)
  if (!isOpen && !isAnimating) return null;

  // Set a dynamic class for the modal size
  const modalSizeClasses = {
    xsmall: 'w-full mx-0 sm:mx-5 sm:w-3/4 md:w-2/3 lg:w-1/4',
    small: 'w-full mx-0 sm:mx-5 sm:w-4/5 md:w-3/4 lg:w-1/3',
    medium: 'w-full mx-0 sm:mx-5 sm:w-5/6 md:w-4/5 lg:w-1/2',
    large: 'w-full sm:w-11/12 lg:w-4/5',
  };

  // Positioning logic
  const positionClasses = {
    center: 'items-center',
    bottom: 'items-end sm:items-center',
  };

  return ReactDOM.createPortal(
    <div className={`
      fixed inset-0 z-40 flex justify-center 
      ${positionClasses[position] || positionClasses.center}
    bg-white/30 dark:bg-gray-900/30 backdrop-blur-xs
      transition-opacity duration-300 
      ${isOpen ? 'opacity-100' : 'opacity-0'
      }
    `}
    >
      <div
        className={`
    bg-white
    border border-gray-300
    dark:bg-gray-700
    dark:border-gray-500
    dark:text-gray-100
    shadow-md
    flex flex-col
    overflow-y-auto

    transition-all duration-300 transform

${isOpen
            ? 'translate-y-0 opacity-100 scale-100'
            : position === 'bottom'
              ? 'translate-y-full sm:translate-y-0 sm:scale-95 opacity-0'
              : 'scale-95 opacity-0'
          }

    ${fullWidth
            ? 'w-full max-w-4/5'
            : modalSizeClasses[size] || modalSizeClasses.medium
          }

    ${fullHeight
            ? 'h-screen sm:h-screen'
            : 'max-h-[90vh]'
          }

    ${position === 'bottom'
            ? `
          rounded-t-3xl
          rounded-b-none
          sm:rounded-3xl
        `
            : `
          rounded-3xl
        `
          }
  `}
      >


        {variant === 'sidebar' ? (
          <div className='flex flex-col lg:flex-row'>
            {/* Left side (tabs + close) */}
            <div className="
              w-full lg:w-1/3 
              p-4 
              flex flex-col 
              border-r border-gray-200 dark:border-gray-700
            bg-gray-100 dark:bg-gray-800  
            dark:text-gray-100 
              transition-all duration-300
            ">
              <div className='flex justify-between align-middle'>
                <Button
                  variant="secondary"
                  icon={<IconX size={18} />}
                  iconOnly
                  label="Close"
                  className='bg-transparent'
                  onClick={onClose}
                  rounded='full'
                />
              </div>
              <div className="flex lg:flex-col pt-2 gap-2 overflow-x-auto lg:overflow-visible">
                {sidebarTabs.map((tab) => {
                  const isActive = activeTab === tab.id;

                  return (
                    <motion.button
                      key={tab.id}
                      type="button"
                      onClick={() => onTabChange?.(tab.id)}
                      whileTap={{ scale: 0.97 }}
                      className={`
                        relative w-full text-left px-3 py-2 rounded-lg text-sm
                        cursor-pointer
                        ${tab.icon ? 'flex items-center' : ''}
                        transition-colors duration-200
                        ${isActive
                          ? 'text-black dark:text-gray-100'
                          : 'text-gray-700 dark:text-gray-100'
                        }
                    `}
                    >
                      {/* Animated active background */}
                      {isActive && (
                        <motion.span
                          layoutId="modal-sidebar-active"
                          className="absolute inset-0 rounded-lg bg-white dark:bg-gray-700 shadow-sm"
                          transition={{
                            type: 'spring',
                            stiffness: 400,
                            damping: 30,
                          }}
                        />
                      )}

                      {/* Tab content */}
                      <span className="relative z-10 flex items-center">
                        {tab.icon && <span className="mr-2">{tab.icon}</span>}
                        {tab.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            {/* Right side (content) */}
            <div
              className="
                w-full
                lg:w-2/3
                p-6
                flex flex-col
                min-h-[480px]
                overflow-y-auto
        ">
              <div className="flex-grow overflow-y-auto text-sm">{content}</div>
              {actions && <div className="mt-6">{actions}</div>}
            </div>
          </div>
        ) : (
          <>
            {(title || showCloseButton) && (
              <div className="py-4 px-7 flex justify-between items-center">
                {title ? (
                  <div className='modal-title text-lg font-semibold'>{title}</div>
                ) : (
                  <div />
                )}
                {showCloseButton && (
                  <Button
                    variant="secondary"
                    icon={<IconX size={18} />}
                    iconOnly
                    label="Close"
                    className='bg-transparent'
                    onClick={onClose}
                    rounded='full'
                  />
                )}
              </div>
            )}

            <div className="flex-grow overflow-y-auto py-4 [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)] [mask-repeat:no-repeat] [mask-size:100%_100%]">
              {content}
            </div>
            <div className="py-4 px-10 flex justify-center">
              {actions}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body // Append modal to the body
  );
};

export default Modal;
