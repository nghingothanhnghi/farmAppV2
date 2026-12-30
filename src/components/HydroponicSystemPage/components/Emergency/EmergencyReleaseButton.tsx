
import React from 'react';
import Button from '../../../common/Button';

interface EmergencyReleaseButtonProps {
  label: string;
  busy?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

const EmergencyReleaseButton: React.FC<EmergencyReleaseButtonProps> = ({
  label,
  busy = false,
  disabled = false,
  onClick,
}) => {
  return (
    <Button
      variant="outline"
      size="sm"
      rounded="lg"
      label={label}
      disabled={busy || disabled}
      onClick={onClick}
    />
  );
};

export default EmergencyReleaseButton;
