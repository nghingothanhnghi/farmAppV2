// src/components/HydroponicSystemPage/HydroponicSystemPage.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import PageTitle from '../common/PageTitle';
import LinearProgress from '../common/LinearProgress';
import DropdownButton from '../common/DropdownButton';
import Tabs from "../common/Tabs";
import WaterLevelBucket from '../common/chartCustom/WaterLevelBucket';
import { IconPlus, IconArtboard, IconDashboard, IconTimeline, IconPhotoSensor, IconSettings, IconEyeSearch, IconGitCherryPick, IconActivity } from '@tabler/icons-react';
import { useHydroSystem } from '../../hooks/useHydroSystem';
import { useAuth } from '../../contexts/authContext';
import type { SystemStatusPerDevice } from '../../models/interfaces/HydroSystem';

// Import dashboard components
import StageTimeline from '../common/StageTimeline';
import CameraByLocation from './components/CameraByLocation';
import LocationPanel from './components/LocationPanel';
import StatusCard from './components/StatusCard';
import MultiActuatorControlPanel from './components/MultiActuatorControlPanel';
import SchedulerControlPanel from './components/SchedulerControlPanel';
import HardwareDetection from './components/HardwareDetection';
import SensorChart from './components/SensorChart';
import AlertsPanel from './components/AlertsPanel';
import SettingsPanel from './components/SettingsPanel';
import AiVisionPanel from './components/AiVision/AiVisionPanel';
import ActivityLog from './components/ActivityLog';
import EmergencyStopPanel from './components/EmergencyStopPanel';
import Button from '../common/Button';

import './HydroponicSystemPage.css';

const HydroponicSystemPage: React.FC = () => {
  const {
    deviceStatusList,
    sensorData,
    // thresholds,
    alerts,
    controlActions,
    loading,
    error,
    actions
  } = useHydroSystem();

  const { t } = useTranslation();
  const { isSuperAdmin, hasModule, can } = useAuth();
  const canEditEquipment = can('hydro.equipment.edit');
  const canUseCamera = hasModule('camera');
  const navigate = useNavigate();

  const [activeDeviceId, setActiveDeviceId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("overview");

  // Automatically select first device on load
  useEffect(() => {
    if (!activeDeviceId && deviceStatusList.length > 0) {
      setActiveDeviceId(deviceStatusList[0].device_id);
    }
  }, [deviceStatusList, activeDeviceId]);

  // Find current device or fallback
  const currentDevice = useMemo<SystemStatusPerDevice | null>(() => {
    if (!deviceStatusList.length) return null;
    return (
      deviceStatusList.find((d) => d.device_id === activeDeviceId) ??
      deviceStatusList[0]
    );
  }, [deviceStatusList, activeDeviceId]);

  // Show loading state if still fetching and no devices yet
  if (loading && deviceStatusList.length === 0) {
    return (
      <div className="hydroponic-system-page min-h-screen">
        <PageTitle title="Hydroponic System Dashboard" />
        <LinearProgress
          position="absolute"
          thickness="h-1"
          duration={3000}
        />
      </div>
    );
  }

  // ✅ Handle "No devices found" gracefully (instead of error)
  if (error && error.includes("No devices found for this user")) {
    return (
      <div className="hydroponic-system-page min-h-screen">
        <PageTitle title="Hydroponic System Dashboard" />
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
          <div className="text-gray-400 text-4xl mb-4">📦</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">No Devices Found</h3>
          <p className="text-gray-600 mb-4">
            You don’t have any devices connected yet.
            Please add a hydroponic device to get started.
          </p>
          {canEditEquipment && (
            <Button
              label="➕ Add Device"
              onClick={() => navigate('/hydro-devices')}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2"
              rounded="lg"
            />
          )}
        </div>
      </div>
    );
  }

  // Generic connection/server error
  if (error) {
    return (
      <div className="hydroponic-system-page min-h-screen">
        <PageTitle title="Hydroponic System Dashboard" />
        {/* Still reachable when the status request is what fails */}
        <div className="mb-4"><EmergencyStopPanel /></div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-red-800 mb-2">Connection Error</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <Button
            label="Retry Connection"
            onClick={actions.refreshData}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2"
            rounded="lg"
          />
        </div>
      </div>
    );
  }

  // Fallback if no devices but no error (rare case)
  if (!loading && deviceStatusList.length === 0) {
    return (
      <div className="hydroponic-system-page min-h-screen">
        <PageTitle
          title="Hydroponic System Dashboard"
          subtitle="Monitor and control your hydroponic growing system"
        />
        <div className="bg-white rounded-lg shadow-md border border-gray-100 dark:border-white/5 bg-gradient-to-b from-white to-zinc-50 dark:from-gray-900 dark:to-gray-800 dark:shadow-[0_2px_6px_rgba(0,0,0,0.5)] p-6 py-44 text-center">
          <div className="text-gray-400 text-4xl mb-4">📦</div>
          <h3 className="text-lg font-medium text-gray-700 dark:text-gray-100">No Devices Found</h3>
          <p className="text-gray-900 dark:text-gray-200 mb-4">
            You don’t have any devices connected yet.
            Please add a hydroponic device to get started.
          </p>
          {canEditEquipment && (
            <Button
              label="➕ Add Device"
              onClick={() => navigate('/hydro-devices/new-device')}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2"
              rounded="lg"
            />
          )}
        </div>
      </div>
    );
  }

  const getSensorCount = (sensors: Record<string, any> | undefined): number => {
    if (!sensors) return 0;
    // ignore meta keys
    const ignoredKeys = ["device_id", "device_name"];
    return Object.keys(sensors).filter((key) => !ignoredKeys.includes(key)).length;
  };


  const getTemperatureStatus = () => {
    if (!currentDevice) return 'normal';
    const deviceThresholds = currentDevice.automation?.thresholds;
    const temp = currentDevice.sensors?.temperature;
    if (temp === undefined || !deviceThresholds) return 'normal';
    if (temp > deviceThresholds.temperature_max) return 'error';
    if (temp > deviceThresholds.temperature_max * 0.9) return 'warning';
    return 'normal';
  };

  const getMoistureStatus = () => {
    if (!currentDevice) return 'normal';
    const deviceThresholds = currentDevice.automation?.thresholds;
    const moisture = currentDevice.sensors?.moisture;
    if (moisture === undefined || !deviceThresholds) return 'normal';
    if (moisture < deviceThresholds.moisture_min) return 'error';
    if (moisture < deviceThresholds.moisture_min * 1.1) return 'warning';
    return 'normal';
  };

  const getLightStatus = () => {
    if (!currentDevice) return 'normal';
    const deviceThresholds = currentDevice.automation?.thresholds;
    const light = currentDevice.sensors?.light;
    if (light === undefined || !deviceThresholds) return 'normal';
    if (light < deviceThresholds.light_min) return 'error';
    if (light < deviceThresholds.light_min * 1.1) return 'warning';
    return 'normal';
  };

  const getWaterLevelStatus = () => {
    if (!currentDevice) return 'normal';
    const deviceThresholds = currentDevice.automation?.thresholds;
    const waterLevel = currentDevice.sensors?.water_level;
    if (waterLevel === undefined || !deviceThresholds) return 'normal';
    if (waterLevel < deviceThresholds.water_level_critical) return 'error';
    if (waterLevel < deviceThresholds.water_level_min) return 'warning';
    return 'normal';
  };

  const getEcStatus = () => {
    if (!currentDevice) return 'normal';
    const t = currentDevice.automation?.thresholds;
    const ec = currentDevice.sensors?.ec;
    if (ec == null || !t) return 'normal';
    if (ec < t.ec_min || ec > t.ec_max) return 'error';
    if (ec < t.ec_min * 1.1 || ec > t.ec_max * 0.9) return 'warning';
    return 'normal';
  };

  const getPpmStatus = () => {
    if (!currentDevice) return 'normal';
    const t = currentDevice.automation?.thresholds;
    const ppm = currentDevice.sensors?.ppm;
    if (ppm == null || !t) return 'normal';
    if (ppm < t.ppm_min || ppm > t.ppm_max) return 'error';
    if (ppm < t.ppm_min * 1.1 || ppm > t.ppm_max * 0.9) return 'warning';
    return 'normal';
  };

  const getRainStatus = () => {
    if (!currentDevice) return 'normal';
    const rainDetected = currentDevice.sensors?.rain_detected;
    const intensity = currentDevice.sensors?.rain_intensity ?? 0;
    const strongThreshold = currentDevice.automation?.thresholds?.rain_strong_threshold ?? 10;
    if (!rainDetected) return 'normal';
    if (intensity >= strongThreshold) return 'error';
    return 'warning';
  };


  const tabs = [
    {
      id: "overview",
      label: t("hydro_system.panels.overview"),
      icon: <IconDashboard stroke={2} size={18} />,
      content: activeTab === "overview" && (
        <div className="space-y-6">
          <div className='
              flex flex-col lg:flex-row gap-6 
              lg:h-[calc(100vh-325px)]
              lg:max-h-[600px]
              lg:min-h-0
              lg:overflow-hidden
            '>
            <div className='flex-1 min-h-0 min-w-0 overflow-hidden'>
              {canUseCamera && <CameraByLocation location={currentDevice?.location} />}
            </div>
            <div className='lg:w-[350px] lg:flex-none space-y-2 flex flex-col min-h-0 lg:overflow-y-auto'>
              {/* Location Panel */}
              <LocationPanel
                title={currentDevice?.location || "Unknown Location"}
                description={
                  currentDevice ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <IconArtboard size={14} className="text-blue-500" />
                        <span className='truncate max-w-36'>{currentDevice.device_name || `ID ${currentDevice.device_id}`}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <IconActivity size={14} className="text-blue-500" />
                        <span>{getSensorCount(currentDevice.sensors)}</span>
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <IconGitCherryPick size={14} className="text-emerald-500" />
                        <span>{currentDevice.actuators?.length ?? 0}</span>
                      </span>
                    </div>
                  ) : (
                    "No device data available."
                  )
                }
              />
              {currentDevice?.growing_batch && (
                <StageTimeline
                  stages={currentDevice.growing_batch.stages}
                  plantName={currentDevice.growing_batch.plant_name}
                  showPlantName={true}
                  daysGrowing={currentDevice.growing_batch.days_growing}
                  currentStageId={currentDevice.growing_batch.current_stage_id}
                  showCountdown={true}
                  className='bg-white rounded-lg shadow border border-gray-100 dark:border-white/5 bg-gradient-to-b from-white to-zinc-50 dark:from-gray-900 dark:to-gray-800 dark:shadow-[0_2px_6px_rgba(0,0,0,0.5)] px-4 py-2'
                />
              )}
              {/* Control Panel */}
              <MultiActuatorControlPanel
                systemStatus={currentDevice}
                onManualModeChange={(id, state) => {
                  actions.setActuatorManualMode(id, state);
                }}
                onStop={(id) => {
                  actions.stopActuator(id); // 👈 new
                }}
                loading={loading}
              />
              <SchedulerControlPanel
                schedulerState={currentDevice?.system?.scheduler_state ?? false}
                onStart={() => { if (currentDevice?.device_id) actions.startSystemScheduler(currentDevice.device_id); }}
                onStop={() => { if (currentDevice?.device_id) actions.stopSystemScheduler(currentDevice.device_id); }}
                onRestart={() => { if (currentDevice?.device_id) actions.restartSystemScheduler(currentDevice.device_id); }}
                loading={loading}
                canControl={isSuperAdmin}
                title={t("hydro_system.cards.systemScheduler.label")}
                summary={t("hydro_system.cards.systemScheduler.description")}
              />
            </div>
          </div>
          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-[1fr_1fr_1fr_350px] auto-rows-fr gap-6">
            <StatusCard
              className='row-span-2'
              title={t("hydro_system.cards.waterLevel.label")}
              value={currentDevice?.sensors?.water_level?.toFixed(1) || '--'}
              unit={t("hydro_system.cards.waterLevel.unit")}
              status={getWaterLevelStatus()}
              icon="🚰">
              <WaterLevelBucket level={currentDevice?.sensors?.water_level || 0} />
            </StatusCard>

            <StatusCard
              title={t("hydro_system.cards.temperature.label")}
              value={currentDevice?.sensors?.temperature?.toFixed(1) || '--'}
              unit={t("hydro_system.cards.temperature.unit")}
              status={getTemperatureStatus()}
              icon="🌡️"
            />
            <StatusCard
              title={t("hydro_system.cards.humidity.label")}
              value={currentDevice?.sensors?.humidity?.toFixed(1) || '--'}
              unit={t("hydro_system.cards.humidity.unit")}
              status="normal"
              icon="💧"
            />
            {/* Activity Log, Right side, tall block */}
            <ActivityLog className='row-span-3' actions={controlActions} />
            <StatusCard
              title={t("hydro_system.cards.moisture.label")}
              value={currentDevice?.sensors?.moisture?.toFixed(1) || '--'}
              unit={t("hydro_system.cards.moisture.unit")}
              status={getMoistureStatus()}
              icon="🌱"
            />
            <StatusCard
              title={t("hydro_system.cards.light.label")}
              value={currentDevice?.sensors?.light?.toFixed(0) || '--'}
              unit={t("hydro_system.cards.light.unit")}
              status={getLightStatus()}
              icon="☀️"
            />

            <StatusCard
              title={t("hydro_system.cards.ec.label")}
              value={
                currentDevice?.sensors?.ec != null
                  ? currentDevice.sensors.ec.toFixed(2)
                  : '--'
              }
              unit={t("hydro_system.cards.ec.unit")}
              status={getEcStatus()}
              icon="🧪"
            />

            <StatusCard
              title={t("hydro_system.cards.ph.label")}
              value={
                currentDevice?.sensors?.ppm != null
                  ? currentDevice.sensors.ppm.toFixed(0)
                  : '--'
              }
              unit={t("hydro_system.cards.ph.unit")}
              status={getPpmStatus()}
              icon="🧬"
            />
            <StatusCard
              title={t("hydro_system.cards.rain.label")}
              value={currentDevice?.sensors?.rain_intensity?.toFixed(1) ?? '0.0'}
              unit={t("hydro_system.cards.rain.unit")}
              status={getRainStatus()}
              icon={currentDevice?.sensors?.rain_detected ? '🌧️' : '☀️'}
            />
          </div>
          {/* Alerts Panel */}
          <AlertsPanel
            alerts={alerts}
            onResolveAlert={actions.resolveAlert}
          />
        </div>
      ),
    },
    {
      id: "charts",
      label: t("hydro_system.panels.charts"),
      icon: <IconTimeline stroke={2} size={18} />,
      content: activeTab === "charts" && (
        <div className="space-y-6">
          <SensorChart
            data={sensorData}
            type="water_level"
            title="Water Level"
            unit="cm"
            color="#6366f1" // Indigo
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SensorChart
              data={sensorData}
              type="temperature"
              title="Temperature"
              unit="°C"
              color="#ef4444"
            />
            <SensorChart
              data={sensorData}
              type="humidity"
              title="Humidity"
              unit="%"
              color="#3b82f6"
            />
            <SensorChart
              data={sensorData}
              type="moisture"
              title="Soil Moisture"
              unit="%"
              color="#10b981"
            />
            <SensorChart
              data={sensorData}
              type="light"
              title="Light Level"
              unit="lux"
              color="#f59e0b"
            />
          </div>
        </div>
      ),
    },
    ...(canUseCamera ? [{
      id: "hardware",
      label: t("hydro_system.panels.hardwareDetection"),
      icon: <IconPhotoSensor stroke={2} size={18} />,
      content: activeTab === "hardware" && currentDevice?.location && (
        <HardwareDetection location={currentDevice.location} />
      ),
    }] : []),
    {
      id: "ai-vision",
      label: t("hydro_system.panels.aiVision"),
      icon: <IconEyeSearch stroke={2} size={18} />,
      content: activeTab === "ai-vision" && currentDevice?.growing_batch && (
        <AiVisionPanel hydroBatchId={currentDevice.growing_batch.id} />
      ),
    },
    {
      id: "settings",
      label: t("hydro_system.panels.thresholdSetting"),
      icon: <IconSettings stroke={2} size={18} />,
      content: activeTab === "settings" && (
        <SettingsPanel
          thresholds={currentDevice?.automation?.thresholds || null}
          onUpdateThresholds={(newThresholds) => {
            if (!currentDevice) return;
            actions.updateSystemThresholds(currentDevice.device_id, newThresholds);
          }}
          loading={loading}
        />
      ),
    },
  ];

  return (
    <div className="hydroponic-system-page min-h-screen">
      <PageTitle
        title={t("hydro_system.page_title")}
        subtitle={t("hydro_system.sub_title")}
        actions={
          <div className='flex space-x-0.5'>
            {/* Device Selector */}
            <DropdownButton
              label={
                <div className="flex items-center gap-2">
                  <IconArtboard size={18} />
                  <span>
                    {currentDevice
                      ? `${currentDevice.device_name || `ID ${currentDevice.device_id}`}`
                      : 'Select Device'}
                  </span>
                </div>
              }
              items={deviceStatusList
                .filter((device) => device?.device_id !== undefined)
                .map((device) => ({
                  label: device.device_name || `Device ID ${device.device_id}`,
                  value: device.device_id.toString(),
                }))}
              onSelect={(item) => setActiveDeviceId(Number(item.value))}
              className='bg-transparent'
            />
            <Button
              variant="secondary"
              icon={<IconPlus size={18} />}
              iconOnly
              rounded='full'
              label="Close"
              className='bg-transparent'
              onClick={() => navigate('/hydro-devices')}
            />
          </div>
        }
      />
      <div className="mb-4"><EmergencyStopPanel /></div>
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        variant="pill"
        equalWidth={false}
      />
      {/* Refresh Button */}
      <div className="fixed bottom-50 lg:bottom-6 right-6">
        <Button
          variant='secondary'
          label={loading ? '⟳' : '🔄'}
          onClick={actions.refreshData}
          disabled={loading}
        />
      </div>
    </div>
  );
};

export default HydroponicSystemPage;