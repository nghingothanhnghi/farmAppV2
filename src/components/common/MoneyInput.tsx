
import React from 'react';
import { FloatingLabelInput } from './Form';
import { formatNumber } from '../../utils/formatters';
import { parseWholeAmount } from '../../utils/billiard';

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (raw: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/** Whole-number VND input that displays thousands separators. */
const MoneyInput: React.FC<Props> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
  className = 'w-full',
}) => {
  const amount = parseWholeAmount(value);

  return (
    <FloatingLabelInput
      id={id}
      type="text"
      inputMode="numeric"
      label={label}
      placeholder={placeholder}
      value={amount === null ? '' : formatNumber(amount, '', 0)}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      alwaysFloat
      className={className}
    />
  );
};

export default MoneyInput;
