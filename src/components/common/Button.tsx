import React from 'react';

interface ButtonProps {
  label?: string;
  children?: React.ReactNode;
  onClick?: () => void;
  onMouseEnter?: () => void; // ✅ add this
  onMouseLeave?: () => void; // ✅ add this
  variant?: 'primary' | 'secondary' | 'danger' | 'link' | 'dark' | 'outline';
  disabled?: boolean;
  fullWidth?: boolean;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  iconOnly?: boolean;
  size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg';
  rounded?: 'full' | 'sm' | 'md' | 'lg';
  linkColor?: 'blue' | 'green' | 'red' | 'gray' | 'orange';
  shadow?: 'none' | 'soft' | 'raised' | 'blue' | 'cyan' | 'colored';
}

const Button: React.FC<ButtonProps> = ({
  label,
  children,
  onClick,
  onMouseEnter,
  onMouseLeave,
  variant = 'primary',
  disabled = false,
  fullWidth = false,
  type = 'button',
  className = '',
  icon,
  iconPosition = 'left',
  iconOnly = false,
  size = 'md',
  rounded,
  linkColor = 'blue',
  shadow = 'none',
}) => {

  const baseStyles =
  'inline-flex items-center justify-center font-medium focus:outline-none transition-all duration-200 gap-2';  

  const sizeStyles = {
    xxs: 'text-[10px] py-1 px-2',
    xs: 'text-xs px-2 py-1',
    sm: 'text-sm px-3 py-1.5',
    md: 'text-base px-4 py-2',     // default
    lg: 'text-lg px-5 py-3',
  };

  const iconOnlySizeStyles = {
    xxs: 'w-5 h-5 text-[10px] px-1',
    xs: 'w-6 h-6 text-xs p-1',
    sm: 'w-8 h-8 text-sm p-1.5',
    md: 'w-10 h-10 text-base p-2',
    lg: 'w-12 h-12 text-lg p-3',
  };

  const linkColorStyles = {
    blue: 'text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300',
    green: 'text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300',
    red: 'text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300',
    gray: 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200',
    orange: 'text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300',
  };

  const variantStyles = {
    primary: 'bg-orange-600 text-white hover:bg-orange-700',
    secondary: 'bg-gray-100 text-gray-800 hover:bg-gray-300 dark:bg-transparent dark:text-gray-100 dark:hover:bg-gray-600',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    link: `bg-transparent text-blue-600 hover:underline p-0 ${linkColorStyles[linkColor]}`,
    dark: 'bg-gray-800 text-white hover:bg-black dark:bg-gray-900 dark:hover:bg-black',
    outline: `bg-transparent border border-slate-200 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800`,
  };

  const roundedStyles = {
    full: 'rounded-full',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
  };

  const shadowStyles = {
    none: '',
    soft: 'shadow-[0_4px_10px_-3px_rgba(15,23,42,0.25)] hover:shadow-[0_6px_14px_-3px_rgba(15,23,42,0.3)] dark:shadow-[0_4px_10px_-3px_rgba(0,0,0,0.5)]',
    raised: 'shadow-[0_5px_8px_-2px_rgba(15,23,42,0.3),0_10px_18px_-6px_rgba(15,23,42,0.25)] hover:shadow-[0_8px_12px_-2px_rgba(15,23,42,0.35),0_14px_24px_-6px_rgba(15,23,42,0.3)] hover:-translate-y-0.5 active:translate-y-0 dark:shadow-[0_5px_12px_-3px_rgba(0,0,0,0.7)]',
    blue: 'shadow-[0_5px_12px_-3px_rgba(37,99,235,0.6),0_8px_20px_-5px_rgba(37,99,235,0.35)] hover:shadow-[0_8px_18px_-3px_rgba(37,99,235,0.7)]',
    cyan: 'shadow-[0_5px_12px_-3px_rgba(6,182,212,0.55),0_8px_20px_-5px_rgba(6,182,212,0.35)] hover:shadow-[0_8px_18px_-3px_rgba(6,182,212,0.65)]',
    colored: 'shadow-[0_5px_12px_-3px_rgba(0,0,0,0.3)] hover:shadow-[0_8px_16px_-3px_rgba(0,0,0,0.4)]',
  };

  const shapeClass =
    rounded !== undefined
      ? roundedStyles[rounded]
      : iconOnly
        ? '' // Let ButtonGroup apply rounded if needed
        : ''; // Also blank for normal buttons if no rounded specified

  // Links should remain flat.
  const shadowClass = variant === 'link' ? '' : shadowStyles[shadow];

  const widthStyles = fullWidth ? 'w-full' : '';
  const disabledStyles = disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer';
  const iconOnlyStyles = iconOnly ? 'justify-center items-center gap-0' : '';

  const sizeClass = iconOnly
    ? iconOnlySizeStyles[size]
    : sizeStyles[size];

  return (
    <button
      type={type}
      className={`
        ${baseStyles} 
        ${shapeClass} 
        ${variantStyles[variant]} 
        ${sizeClass} 
        ${widthStyles} 
        ${disabledStyles} 
        ${iconOnlyStyles} 
        ${shadowClass}
        ${className}
      `}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      disabled={disabled}
      title={iconOnly && typeof label === 'string' ? label : undefined}
    >
      {icon && iconPosition === 'left' && <span className="flex-shrink-0">{icon}</span>}
      {!iconOnly && (children ?? label)}
      {icon && iconPosition === 'right' && <span className="flex-shrink-0">{icon}</span>}
    </button>
  );
};

export default Button;