// src/components/common/FullScreenButton.tsx

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconMaximize, IconMinimize } from '@tabler/icons-react';
import Button from './Button';

const FULLSCREEN_KEY = 'app-fullscreen';

const FullScreenButton: React.FC = () => {
  const { t } = useTranslation();

  const [isFullscreen, setIsFullscreen] = useState(
    () => !!document.fullscreenElement
  );

  useEffect(() => {
    // Try to restore the user's fullscreen preference.
    const shouldRestore = localStorage.getItem(FULLSCREEN_KEY) === 'true';

    if (shouldRestore && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        // Browsers may block fullscreen without a user gesture.
        // Keep the preference so the user can still enter manually.
      });
    }

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        localStorage.setItem(FULLSCREEN_KEY, 'false');
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        localStorage.setItem(FULLSCREEN_KEY, 'false');
        await document.exitFullscreen();
      } else {
        localStorage.setItem(FULLSCREEN_KEY, 'true');
        await document.documentElement.requestFullscreen();
      }
    } catch (error) {
      console.error('Fullscreen error:', error);
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      icon={isFullscreen ? <IconMinimize size={18} /> : <IconMaximize size={18} />}
      label={isFullscreen ? t('common.exitFullscreen') : t('common.fullscreen')}
      onClick={toggleFullscreen}
      iconOnly
      rounded="full"
    />
  );
};

export default FullScreenButton;