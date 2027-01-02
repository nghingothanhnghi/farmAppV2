// src/components/HydroponicSystemPage/components/DeviceForm.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router'; // Add this at the top of your file
import { useTranslation } from 'react-i18next';
import { useHydroSystem } from '../../../hooks/useHydroSystem';
import { useAuth } from '../../../contexts/authContext';
import type { HydroActuator } from '../../../models/interfaces/HydroSystem';
import Form, { FormGroup, FormLabel, FormInput, FormActions } from '../../../components/common/Form';
import Button from '../../../components/common/Button';
import type { HydroDevice } from '../../../models/interfaces/HydroSystem';
import ActuatorCard from './ActuatorCard';
import EmptyState from '../../common/EmptyState';
import noDataAnimation from '../../../assets/lottie/empty_data.json'

type Props = {
    formData: Partial<HydroDevice>;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onSubmit: (e: React.FormEvent) => void;
    loading: boolean;
    isEdit: boolean;
    fieldErrors: Record<string, string>;
};

const fields: [keyof HydroDevice, string, string, boolean, string?][] = [
    ['name', 'Tên thiết bị', 'text', true, 'Tên gọi để bạn dễ nhớ. Ví dụ: "Andruno 1, Esp32 WROM Dev".'],
    ['device_id', 'Mã thiết bị', 'text', true, 'Mã riêng của thiết bị (không trùng nhau). thường là serial number'],
    ['location', 'Vị trí đặt', 'text', false, 'Có thể bỏ qua. Ví dụ: \"Khu trồng A\".'],
    ['type', 'Loại thiết bị', 'text', false, 'Ví dụ: cảm biến, máy bơm, bộ điều khiển.'],
];

const DeviceForm: React.FC<Props> = ({
    formData,
    onChange,
    onSubmit,
    loading,
    isEdit,
    fieldErrors,
}) => {
    const { t } = useTranslation();
    const { can } = useAuth();
    const canEdit = can('hydro.equipment.edit');

    const navigate = useNavigate();
    const { actions } = useHydroSystem();
    const [actuators, setActuators] = useState<HydroActuator[]>([]);


    const loadActuators = React.useCallback(async () => {
        if (!formData.id) return;
        const data = await actions.fetchActuatorsByDevice(formData.id);
        setActuators(data);
    }, [formData.id]);

    useEffect(() => {
        if (isEdit && formData.id) {
            loadActuators();
        }
    }, [isEdit, formData.id, loadActuators]);
    return (
        <Form onSubmit={onSubmit} className="mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-[2.5fr_1fr] items-stretch min-h-0 gap-8">
                <div className="
                    space-y-6
                    bg-white bg-gradient-to-b from-white to-zinc-50 dark:from-gray-900 dark:to-gray-800 
                    border border-gray-100 dark:border-white/5
                    rounded-lg
                    shadow dark:shadow-[0_2px_6px_rgba(0,0,0,0.5)] 
                    p-4
            ">
                    {fields.map(([name, label, type, required, helper], index) => (
                        <React.Fragment key={name}>
                            <FormGroup className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <FormLabel htmlFor={name}>{label}</FormLabel>
                                    {helper && (
                                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                            {helper}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <FormInput
                                        id={name}
                                        name={name}
                                        type={type}
                                        value={(formData[name] ?? '') as string | number}
                                        onChange={onChange}
                                        required={required}
                                    />

                                    {fieldErrors[name] && (
                                        <p className="text-red-500 text-xs mt-1">
                                            {fieldErrors[name]}
                                        </p>
                                    )}
                                </div>
                            </FormGroup>

                            {index < fields.length - 1 && (
                                <hr
                                    role="presentation"
                                    className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"
                                />
                            )}
                        </React.Fragment>
                    ))}

                </div>
                <div className='
                    space-y-0.5
                    flex flex-col min-h-0
                    shadow-sm
                  bg-white border border-gray-100
                  dark:bg-gray-800/80 dark:border-gray-700
                    rounded-lg
                    overflow-hidden
                '>
                    <div className="p-4 shrink-0">
                        <h3
                            className="text-sm font-medium text-gray-700 dark:text-gray-100 line-clamp-1"
                        >
                            {t("actuator.title_list")}
                        </h3>
                    </div>
                    <div className="flex-1 min-h-0 space-y-0.5 overflow-y-auto overscroll-contai px-3 pb-4">
                        {actuators.length > 0 ? (
                            <div className="space-y-0.5">
                                {actuators.map((actuator) => (
                                    <ActuatorCard
                                        key={actuator.id}
                                        actuator={actuator}
                                        allActuators={actuators}
                                        variant="linked"
                                        onUpdated={loadActuators}
                                        onToggle={(id, active) => {
                                            actions.patchActuator(id, { is_active: active }).then(loadActuators);
                                        }}
                                    />
                                ))}
                            </div>
                        ) : (
                            <EmptyState
                                animationData={noDataAnimation}
                                message="No actuators linked to this device"
                            />
                        )}
                    </div>

                </div>
            </div>
            <FormActions className='mt-10 dark:bg-gray-900 grid grid-cols-1 md:grid-cols-2 lg:flex lg:justify-end gap-4'>
                <Button
                    type="button"
                    label="Back"
                    variant="secondary"
                    onClick={() => navigate('/hydro-devices')}
                    className="md:w-auto"
                    fullWidth={true}
                    rounded='lg'
                />
                {canEdit && <Button
                    type="submit"
                    label={
                        loading
                            ? isEdit
                                ? 'Updating...'
                                : 'Creating...'
                            : isEdit
                                ? 'Update Device'
                                : 'Create Device'
                    }
                    disabled={loading}
                    variant="primary"
                    className="md:w-auto"
                    fullWidth={true}
                    rounded='lg'
                />}
            </FormActions>
        </Form>
    );
};

export default DeviceForm;
