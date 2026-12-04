// src/components/common/FullScreenButton.tsx

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconMaximize, IconMinimize } from '@tabler/icons-react';
import Button from './Button';


const FullScreenButton: React.FC = () => {
    const { t } = useTranslation(); 
  const [isFullscreen, setIsFullscreen] = useState(
    !!document.fullscreenElement
  );

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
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