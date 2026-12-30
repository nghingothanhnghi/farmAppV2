//src/components/HydroponicSystemPage/components/Emergency/EmergencyStopButton.tsx
import React from 'react';
import { IconAlertOctagon } from '@tabler/icons-react';
import Button from '../../../common/Button';
import Spinner from '../../../common/Spinner';

interface EmergencyStopButtonProps {
  label: string;
  busy?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

const EmergencyStopButton: React.FC<EmergencyStopButtonProps> = ({
  label,
  busy = false,
  disabled = false,
  onClick,
}) => {
  return (
    <Button
      variant="danger"
      size="sm"
      rounded="lg"
      icon={
        busy
          ? <Spinner size={14} />
          : <IconAlertOctagon size={18} />
      }
      label={label}
      disabled={busy || disabled}
      onClick={onClick}
    />
  );
};

export default EmergencyStopButton;
