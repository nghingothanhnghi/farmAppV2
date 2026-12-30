import React from 'react';
import { IconHistory } from '@tabler/icons-react';
import Button from '../../../common/Button';

interface HistoryButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

const HistoryButton: React.FC<HistoryButtonProps> = ({
  label,
  onClick,
  disabled = false,
}) => (
  <Button
    variant="secondary"
    size="sm"
    rounded="lg"
    icon={<IconHistory size={16} />}
    label={label}
    onClick={onClick}
    disabled={disabled}
  />
);

export default HistoryButton;