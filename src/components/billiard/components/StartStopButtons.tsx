// src/components/billiard/components/StartStopButtons.tsx
// import React from 'react';
// import { IconPlayerPlay, IconPlayerStop } from '@tabler/icons-react';
// import { motion, AnimatePresence } from 'framer-motion';
// import Button from '../../common/Button';
// import type { TableStatus } from '../../../models/interfaces/Billiard';
// import { useTranslation } from 'react-i18next';

// interface Props {
//   status: TableStatus | 'stopped';
//   busy?: boolean;
//   disabled?: boolean;
//   onStart?: () => void;
//   onStop?: () => void;
//   size?: 'xs' | 'sm' | 'md'| 'lg';
//   fullWidth?: boolean;
//   iconOnly?: boolean;
// }

// /** Start for available tables, Stop for playing ones. Disabled while in flight. */
// const StartStopButtons: React.FC<Props> = ({
//   status,
//   busy = false,
//   disabled = false,
//   onStart,
//   onStop,
//   size = 'md',
//   fullWidth = false,
//   iconOnly = false
// }) => {

// const {t} = useTranslation(); 

//   if (status === 'available' && onStart) {
//     return (
//       <Button
//         label={iconOnly ? undefined : busy ? t('btn.stopping', { defaultValue: 'Stopping...' }) : t('btn.stop_session')}
//         icon={<IconPlayerPlay size={16} />}
//         iconPosition="left"
//         onClick={onStart}
//         disabled={busy || disabled}
//         size={size}
//         rounded="lg"
//         fullWidth={fullWidth}
//       />
//     );
//   }
//   if (status === 'playing' && onStop) {
//     return (
//       <Button
//         label={busy ? 'Stopping...' : t("btn.stop_session")}
//         icon={<IconPlayerStop size={16} />}
//         iconPosition="left"
//         variant="danger"
//         onClick={onStop}
//         disabled={busy || disabled}
//         size={size}
//         rounded="lg"
//         fullWidth={fullWidth}
//       />
//     );
//   }
//   return null;
// };

// export default StartStopButtons;



import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IconPlayerPlay, IconPlayerStop } from '@tabler/icons-react';
import Button from '../../common/Button';
import type { TableStatus } from '../../../models/interfaces/Billiard';
import { useTranslation } from 'react-i18next';

interface Props {
  status: TableStatus | 'stopped';
  busy?: boolean;
  disabled?: boolean;
  onStart?: () => void;
  onStop?: () => void;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  iconOnly?: boolean;
}

const StartStopButtons: React.FC<Props> = ({
  status,
  busy = false,
  disabled = false,
  onStart,
  onStop,
  size = 'md',
  fullWidth = false,
  iconOnly = false,
}) => {
  const { t } = useTranslation();

  const label = status === 'available'
    ? busy ? 'Starting...' : t('btn.start_session')
    : busy ? 'Stopping...' : t('btn.stop_session');

  const buttonIcon = status === 'available'
    ? <IconPlayerPlay size={16} />
    : <IconPlayerStop size={16} />;

  if (
    (status === 'available' && onStart) ||
    (status === 'playing' && onStop)
  ) {
    return (
      <Button
        icon={buttonIcon}
        iconPosition="left"
        variant={status === 'playing' ? 'danger' : 'primary'}
        onClick={status === 'available' ? onStart : onStop}
        disabled={busy || disabled}
        size={size}
        rounded="lg"
        fullWidth={fullWidth}
        label={label}
      >
        <AnimatePresence initial={false}>
          {!iconOnly && (
            <motion.span
              key="button-label"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{
                duration: 0.25,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-block overflow-hidden whitespace-nowrap"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </Button>
    );
  }

  return null;
};

export default StartStopButtons;

