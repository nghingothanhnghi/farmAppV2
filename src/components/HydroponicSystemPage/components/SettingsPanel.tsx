// src/components/HydroponicSystemPage/components/SettingsPanel.tsx
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Form, { FormGroup, FormLabel, FormSelect, FormActions } from '../../common/Form'
import type { SystemThresholds as Thresholds } from '../../../models/interfaces/HydroSystem';
import Button from '../../common/Button';
import NumberInput from '../../common/NumberInput';
import { useAlert } from '../../../contexts/alertContext';
import { useAuth } from '../../../contexts/authContext';
import { defaultThresholds } from '../../../constants/defaultThresholds';

interface SettingsPanelProps {
  thresholds: Thresholds | null;
  onUpdateThresholds: (thresholds: Partial<Thresholds>) => void;
  loading?: boolean;
}

// ✅ NEW — actuator types the rain policy applies to, with friendly labels
const RAIN_ACTUATOR_TYPES: { value: string; label: string }[] = [
  { value: "pump", label: "Pump" },
  { value: "water_pump", label: "Water Pump" },
  { value: "valve", label: "Valve" },
  { value: "nutrient_pump", label: "Nutrient Pump" },
  { value: "light", label: "Light" },
  { value: "fan", label: "Fan" },
];

// ✅ NEW — the 3 supported actions per actuator type
const RAIN_ACTION_OPTIONS: { value: "off" | "on" | "ignore"; label: string }[] = [
  { value: "off", label: "Turn Off" },
  { value: "on", label: "Turn On" },
  { value: "ignore", label: "Ignore (no change)" },
];

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  thresholds,
  onUpdateThresholds,
  loading = false
}) => {
  const { t } = useTranslation();

  const { setAlert } = useAlert();
  const { can } = useAuth();
  const canEdit = can('hydro.equipment.edit');
  const [localThresholds, setLocalThresholds] = useState<Thresholds>(defaultThresholds);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (thresholds) {
      // ✅ merge in default rain_actuator_actions in case the API hasn't
      // returned that field yet for older records
      setLocalThresholds({
        ...defaultThresholds,
        ...thresholds,
        rain_actuator_actions: {
          ...defaultThresholds.rain_actuator_actions,
          ...thresholds.rain_actuator_actions,
        },
      });
      setHasChanges(false);
    }
  }, [thresholds]);

  const handleThresholdChange = (key: keyof Thresholds, value: number) => {
    setLocalThresholds(prev => ({
      ...prev,
      [key]: value
    }));
    setHasChanges(true);
  };

  // ✅ NEW — update a single actuator type's rain action
  const handleRainActionChange = (
    actuatorType: string,
    action: "off" | "on" | "ignore"
  ) => {
    setLocalThresholds(prev => ({
      ...prev,
      rain_actuator_actions: {
        ...prev.rain_actuator_actions,
        [actuatorType]: action,
      },
    }));
    setHasChanges(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onUpdateThresholds(localThresholds); // Assume this is async (or wrap in a Promise if not)
      setAlert({ message: 'Thresholds updated successfully.', type: 'success' });
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to update thresholds:', error);
      setAlert({ message: 'Failed to update thresholds.', type: 'error' });
    }
  };


  const handleReset = () => {
    if (thresholds) {
      setLocalThresholds(thresholds);
      setHasChanges(false);
    }
  };

  return (
    <Form 
    onSubmit={handleSave} 
    className="
    space-y-10 
    mx-auto max-w-4xl 
    bg-white bg-gradient-to-b from-white to-zinc-50 dark:from-gray-900 dark:to-gray-800 
    border border-gray-100 dark:border-white/5
    rounded-lg
    shadow dark:shadow-[0_2px_6px_rgba(0,0,0,0.5)] 
    p-4
    ">
      {/* Read-only for people who may not change thresholds */}
      <fieldset disabled={!canEdit} className="contents">
      {/* Threshold Settings */}
      <h3 className="text-base font-medium text-gray-700 dark:text-gray-500 mb-6">Alert Thresholds</h3>
      {/* Moisture Minimum */}
      <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
        <div className='space-y-1'>
          <FormLabel htmlFor="moisture_min">{t('input.minimum_moisture.label')}</FormLabel>
          <p className="text-base/6 text-zinc-500 sm:text-sm/6 dark:text-zinc-400">{t('input.minimum_moisture.helper')}</p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="moisture_min"
            value={localThresholds.moisture_min}
            onChange={(value) => handleThresholdChange('moisture_min', value)}
            min={0}
            max={100}
            step={1}
            className="w-full"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
            %
          </span>
        </div>
      </FormGroup>
      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
      {/* Light Minimum */}
      <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
        <div className='space-y-1'>
          <FormLabel htmlFor="light_min">{t('input.minimum_light.label')}</FormLabel>
          <p className="text-base/6 text-zinc-500 sm:text-sm/6 dark:text-zinc-400">{t('input.minimum_light.helper')}</p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="light_min"
            value={localThresholds.light_min}
            onChange={(value) => handleThresholdChange('light_min', value)}
            min={0}
            max={2000}
            step={10}
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
            lux
          </span>
        </div>
      </FormGroup>
      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
      {/* Temperature Maximum */}
      <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
        <div className='space-y-1'>
          <FormLabel htmlFor="temperature_max">{t('input.maximum_temperature.label')}</FormLabel>
          <p className="text-base/6 text-zinc-500 sm:text-sm/6 dark:text-zinc-400">{t('input.maximum_temperature.helper')}</p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="temperature_max"
            value={localThresholds.temperature_max}
            onChange={(value) => handleThresholdChange('temperature_max', value)}
            min={0}
            max={50}
            step={0.5}
            className="w-full"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
            °C
          </span>
        </div>
      </FormGroup>

      <hr className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5" />
      {/* EC Thresholds */}
      <FormGroup className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div className="space-y-1">
          <FormLabel htmlFor="ec_min">{t('input.minimum_ec.label')}</FormLabel>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {t('input.minimum_ec.helper')}
          </p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="ec_min"
            value={localThresholds.ec_min}
            onChange={(v) => handleThresholdChange('ec_min', v)}
            min={0}
            max={5}
            step={0.1}
          />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 text-sm text-gray-500">
            mS/cm
          </span>
        </div>
      </FormGroup>

      <FormGroup className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div className="space-y-1">
          <FormLabel htmlFor="ec_max">{t('input.maximum_ec.label')}</FormLabel>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {t('input.maximum_ec.helper')}
          </p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="ec_max"
            value={localThresholds.ec_max}
            onChange={(v) => handleThresholdChange('ec_max', v)}
            min={0}
            max={5}
            step={0.1}
          />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 text-sm text-gray-500">
            mS/cm
          </span>
        </div>
      </FormGroup>

      <hr className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5" />
      {/* PPM Thresholds */}
      <FormGroup className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div className="space-y-1">
          <FormLabel htmlFor="ppm_min">{t('input.minimum_ppm.label')}</FormLabel>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {t('input.minimum_ppm.helper')}
          </p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="ppm_min"
            value={localThresholds.ppm_min}
            onChange={(v) => handleThresholdChange('ppm_min', v)}
            min={0}
            max={3000}
            step={10}
          />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 text-sm text-gray-500">
            ppm
          </span>
        </div>
      </FormGroup>

      <FormGroup className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div className="space-y-1">
          <FormLabel htmlFor="ppm_max">{t('input.maximum_ppm.label')}</FormLabel>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {t('input.maximum_ppm.helper')}
          </p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="ppm_max"
            value={localThresholds.ppm_max}
            onChange={(v) => handleThresholdChange('ppm_max', v)}
            min={0}
            max={3000}
            step={10}
          />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 text-sm text-gray-500">
            ppm
          </span>
        </div>
      </FormGroup>


      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
      {/* Water Level Minimum */}
      <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
        <div className='space-y-1'>
          <FormLabel htmlFor="water_level_min">{t('input.minimum_water_level.label')}</FormLabel>
          <p className="text-base/6 text-zinc-500 sm:text-sm/6 dark:text-zinc-400">
            {t('input.minimum_water_level.helper')}
          </p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="water_level_min"
            value={localThresholds.water_level_min}
            onChange={(value) => handleThresholdChange('water_level_min', value)}
            min={0}
            max={100}
            step={1}
            className="w-full"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
            %
          </span>
        </div>
      </FormGroup>
      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>

      {/* Water Level Critical */}
      <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
        <div className='space-y-1'>
          <FormLabel htmlFor="water_level_critical">{t('input.critical_water_level.label')}</FormLabel>
          <p className="text-base/6 text-zinc-500 sm:text-sm/6 dark:text-zinc-400">
            {t('input.critical_water_level.helper')}
          </p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="water_level_critical"
            value={localThresholds.water_level_critical}
            onChange={(value) => handleThresholdChange('water_level_critical', value)}
            min={0}
            max={100}
            step={1}
            className="w-full"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
            %
          </span>
        </div>
      </FormGroup>

      <hr className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5" />
      {/* Rain Thresholds */}
      <FormGroup className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div className="space-y-1">
          <FormLabel htmlFor="rain_strong_threshold">{t('input.strong_rain_threshold.label')}</FormLabel>
          <p className="text-base/6 sm:text-sm/6 text-zinc-500 dark:text-zinc-400">
            {t('input.strong_rain_threshold.helper')}
          </p>
        </div>
        <div className="relative w-50">
          <NumberInput
            id="rain_strong_threshold"
            value={localThresholds.rain_strong_threshold ?? 10}
            onChange={(v) => handleThresholdChange('rain_strong_threshold', v)}
            min={0}
            max={100}
            step={1}
          />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 text-sm text-gray-500">
            mm
          </span>
        </div>
      </FormGroup>

      {/* ✅ NEW — Rain Actuator Actions */}
      <FormGroup className="grid gap-y-6">
        <div className="space-y-1">
          <FormLabel htmlFor="rain_actuator_actions">
            {t('input.rain_actuator_actions.label')}
          </FormLabel>
          <p className="text-base/6 text-zinc-500 sm:text-sm/6 dark:text-zinc-400">
            {t('input.rain_actuator_actions.helper')}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {RAIN_ACTUATOR_TYPES.map(({ value, label }) => (
            <FormGroup key={value} className="grid grid-cols-2 items-center gap-4">
              <FormLabel htmlFor={`rain_action_${value}`} className="text-sm">
                {label}
              </FormLabel>
              <FormSelect
                id={`rain_action_${value}`}
                value={localThresholds.rain_actuator_actions?.[value] ?? "ignore"}
                onChange={(e) =>
                  handleRainActionChange(
                    value,
                    e.target.value as "off" | "on" | "ignore"
                  )
                }
                className="w-full"
              >
                {RAIN_ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </FormSelect>
            </FormGroup>
          ))}
        </div>
      </FormGroup>

      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
      {/* System Information */}
      <div>
        <h3 className="text-base font-medium text-gray-700 dark:text-gray-500 mb-3">System Information</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className='text-xs'>
            <span className="text-gray-500">Last Updated:</span>
            <div className="font-medium mt-1">
              {new Date().toLocaleString()}
            </div>
          </div>
          <div className='text-xs'>
            <span className="text-gray-500">Auto-refresh:</span>
            <div className="font-medium text-green-600 dark:text-green-300 mt-1">
              Every 5 seconds
            </div>
          </div>
        </div>
      </div>
      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>
      </fieldset>
      {canEdit && <FormActions
        className='lg:static fixed bottom-0 left-0 right-0 p-4 grid grid-cols-1 md:grid-cols-2 lg:flex lg:justify-end gap-4'
      >
        <Button
          type="submit"
          label={loading ? 'Saving...' : t('btn.save_changes')}
          disabled={!hasChanges || loading}
          variant="primary"
          className='md:w-auto'
          fullWidth={true}
          rounded='lg'
        />
        <Button
          type="button"
          label={loading ? 'Resetting...' : t('btn.reset')}
          onClick={handleReset}
          disabled={!hasChanges || loading}
          variant="secondary"
          className='md:w-auto'
          fullWidth={true}
          rounded='lg'
        />
      </FormActions>}
    </Form>
  );
};

export default SettingsPanel;