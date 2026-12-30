// src/hooks/useHydroSystemStore.ts

import { useState, useEffect, useCallback, useRef } from 'react';
import { systemService } from '../services/hydroSystemService';
import { actuatorService } from '../services/hydroActuatorService';
import { hardwareDetectionService } from '../services/hardwareDetectionService';
import type {
    SystemAlert,
    ControlAction,
    SensorReading,
    SystemStatusPerDevice,
    SystemThresholds as Thresholds,
    HydroActuator
} from '../models/interfaces/HydroSystem';
import type {
    HardwareDetectionResponse,
    LocationStatusResponse,
    HardwareDetectionSummaryResponse,
    HardwareType,
    ConditionStatus,
    HardwareDetectionCreate,
    BulkHardwareDetectionCreate,
    LocationHardwareInventoryCreate,
    LocationHardwareInventoryUpdate,
} from '../models/interfaces/HardwareDetection';

const MAX_ACTIONS = 10;

const createControlAction = (
    label: string,
    success: boolean,
    message: string
): ControlAction => ({
    action: label,
    timestamp: new Date().toISOString(),
    success,
    message,
});

export const useHydroSystemStore = (enabled = true, cameraEnabled = true) => {
    const wsConnectedRef = useRef(false);
    const [deviceStatusList, setDeviceStatusList] = useState<SystemStatusPerDevice[]>([]);
    const [sensorData, setSensorData] = useState<SensorReading[]>([]);
    const [alerts, setAlerts] = useState<SystemAlert[]>([]);
    const [controlActions, setControlActions] = useState<ControlAction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Hardware Detection States
    const [hardwareDetections, setHardwareDetections] = useState<HardwareDetectionResponse[]>([]);
    const [locationStatus, setLocationStatus] = useState<Record<string, LocationStatusResponse>>({});
    const [detectionSummaries, setDetectionSummaries] = useState<HardwareDetectionSummaryResponse[]>([]);
    const [availableLocations, setAvailableLocations] = useState<string[]>([]);
    const [hardwareTypes, setHardwareTypes] = useState<HardwareType[]>([]);
    const [conditionStatuses, setConditionStatuses] = useState<ConditionStatus[]>([]);
    const [isWebSocketConnected, setIsWebSocketConnected] = useState(false);

    const appendAction = (action: ControlAction) =>
        setControlActions(prev => [action, ...prev.slice(0, MAX_ACTIONS - 1)]);

    const getDeviceThresholds = useCallback(
        (device_id: number) => deviceStatusList.find(d => d.device_id === device_id)?.automation?.thresholds || null,
        [deviceStatusList]
    );

    const fetchSensorData = useCallback(async () => {
        try {
            const data = await systemService.getLatestSensorData();
            setSensorData(data);
        } catch (err) {
            setError('Failed to fetch sensor data');
            console.error(err);
        }
    }, []);

    // Hardware Detection Functions
    const fetchHardwareDetections = useCallback(async (location?: string, hardwareType?: HardwareType) => {
        try {
            const filters: any = {};
            if (location) filters.location = location;
            if (hardwareType) filters.hardware_type = hardwareType;

            const data = await hardwareDetectionService.getDetections(filters);
            setHardwareDetections(data);
        } catch (err) {
            setError('Failed to fetch hardware detections');
            console.error(err);
        }
    }, []);

    const fetchLocationStatus = useCallback(async (location: string) => {
        try {
            const data = await hardwareDetectionService.getLocationStatus(location);
            setLocationStatus(prev => ({ ...prev, [location]: data }));
        } catch (err) {
            setError(`Failed to fetch location status for ${location}`);
            console.error(err);
        }
    }, []);

    const fetchDetectionSummaries = useCallback(async (location?: string) => {
        try {
            const data = await hardwareDetectionService.getDetectionSummaries(location);
            setDetectionSummaries(data);
        } catch (err) {
            setError('Failed to fetch detection summaries');
            console.error(err);
        }
    }, []);

    const fetchAvailableLocations = useCallback(async () => {
        try {
            const data = await hardwareDetectionService.getDetectionLocations();
            setAvailableLocations(data);
        } catch (err) {
            setError('Failed to fetch available locations');
            console.error(err);
        }
    }, []);

    const fetchHardwareTypes = useCallback(async () => {
        try {
            const data = await hardwareDetectionService.getHardwareTypes();
            setHardwareTypes(data);
        } catch (err) {
            setError('Failed to fetch hardware types');
            console.error(err);
        }
    }, []);

    const fetchConditionStatuses = useCallback(async () => {
        try {
            const data = await hardwareDetectionService.getConditionStatuses();
            setConditionStatuses(data);
        } catch (err) {
            setError('Failed to fetch condition statuses');
            console.error(err);
        }
    }, []);

    const fetchActuatorsByDevice = useCallback(async (device_id: number): Promise<HydroActuator[]> => {
        try {
            return await actuatorService.getByDevice(device_id);
        } catch (err) {
            setError(`Failed to fetch actuators for device ${device_id}`);
            console.error(err);
            return [];
        }
    }, []);

    const updateActuator = async (id: number, updates: Partial<HydroActuator>) => {
        return actuatorService.update(id, updates);
    };

    const patchActuator = async (id: number, updates: Partial<HydroActuator>) => {
        return actuatorService.patch(id, updates);
    };

    const deleteActuator = async (id: number) => {
        return actuatorService.delete(id);
    };

    const checkForAlerts = useCallback((statuses: SystemStatusPerDevice[]) => {
        const newAlerts: SystemAlert[] = [];

        statuses.forEach(({ sensors, device_id, device_name, automation }) => {
            const t = automation?.thresholds;
            if (!t) return;

            if (sensors.temperature > t.temperature_max) {
                newAlerts.push({
                    id: `temp-${device_id}-${Date.now()}`,
                    type: 'warning',
                    message: `${device_name}: High temperature (${sensors.temperature}°C > ${t.temperature_max}°C)`,
                    timestamp: new Date().toISOString(),
                    resolved: false,
                });
            }

            if (sensors.moisture < t.moisture_min) {
                newAlerts.push({
                    id: `moisture-${device_id}-${Date.now()}`,
                    type: 'warning',
                    message: `${device_name}: Low moisture (${sensors.moisture}% < ${t.moisture_min}%)`,
                    timestamp: new Date().toISOString(),
                    resolved: false,
                });
            }

            if (sensors.light < t.light_min) {
                newAlerts.push({
                    id: `light-${device_id}-${Date.now()}`,
                    type: 'info',
                    message: `${device_name}: Low light (${sensors.light} lx < ${t.light_min} lx)`,
                    timestamp: new Date().toISOString(),
                    resolved: false,
                });
            }

            if (sensors.rain_detected && sensors.rain_intensity && sensors.rain_intensity >= (t.rain_strong_threshold ?? 10)) {
                newAlerts.push({
                    id: `rain-${device_id}-${Date.now()}`,
                    type: 'warning',
                    message: `${device_name}: Heavy rain detected (${sensors.rain_intensity}mm)`,
                    timestamp: new Date().toISOString(),
                    resolved: false,
                });
            }

            if (sensors.water_level < t.water_level_critical) {
                newAlerts.push({
                    id: `water-critical-${device_id}-${Date.now()}`,
                    type: 'error',
                    message: `${device_name}: Critical water level (${sensors.water_level}% < ${t.water_level_critical}%)`,
                    timestamp: new Date().toISOString(),
                    resolved: false,
                });
            } else if (sensors.water_level < t.water_level_min) {
                newAlerts.push({
                    id: `water-low-${device_id}-${Date.now()}`,
                    type: 'warning',
                    message: `${device_name}: Low water level (${sensors.water_level}% < ${t.water_level_min}%)`,
                    timestamp: new Date().toISOString(),
                    resolved: false,
                });
            }
        });

        setAlerts(prev => [...prev.filter(a => !a.resolved), ...newAlerts]);
    }, []);

    const fetchSystemStatusPerDevice = useCallback(async () => {
        try {
            const data = await systemService.getSystemStatus();
            setDeviceStatusList(data);
            setError(null); // clear any previous error
            checkForAlerts(data);
        } catch (err: any) {
            // Detect Axios timeout / abort
            if (err.code === "ECONNABORTED" || err.message?.includes("aborted")) {
                console.warn("System status request timed out — skipping error display");
                return; // ✅ do not set error, just skip this cycle
            }

            const detail = err?.response?.data?.detail;

            if (detail === "No devices found for this user") {
                setDeviceStatusList([]);
                setError(null); // show empty state, not error
            } else {
                setError(detail || "Failed to fetch system status");
            }

            console.error("fetchSystemStatusPerDevice error:", err);
        }
    }, [checkForAlerts]);


    const createControlHandler = (
        label: string,
        serviceFn: (device_id: number) => Promise<{ status: string }>
    ) => async (device_id: number) => {
        try {
            const result = await serviceFn(device_id);
            appendAction(createControlAction(label, true, result.status));
            await fetchSystemStatusPerDevice();
        } catch {
            appendAction(createControlAction(label, false, `Failed to ${label.toLowerCase()}`));
            setError(`Failed to ${label.toLowerCase()}`);
        }
    };

    // Scheduler control handlers
    const startSystemScheduler = createControlHandler('Start Scheduler', systemService.startScheduler);
    const stopSystemScheduler = createControlHandler('Stop Scheduler', systemService.stopScheduler);
    const restartSystemScheduler = createControlHandler('Restart Scheduler', systemService.restartScheduler);

    const setActuatorManualMode = useCallback(
        async (actuatorId: number, state: boolean | null) => {
            const label =
                state === null
                    ? `Actuator ${actuatorId} AUTO`
                    : `Actuator ${actuatorId} ${state ? "MANUAL ON" : "MANUAL OFF"}`;

            try {
                await systemService.setActuatorManualMode(actuatorId, state);
                appendAction(createControlAction(label, true, "Manual mode updated"));
                await fetchSystemStatusPerDevice();
            } catch (err) {
                // Refused by an emergency stop: not a connection error, keep the dashboard
                const response = (err as { response?: { status?: number; data?: { detail?: string } } }).response;
                if (response?.status === 409) {
                    appendAction(createControlAction(label, false, response.data?.detail ?? "Refused"));
                    await fetchSystemStatusPerDevice();
                    return;
                }
                appendAction(createControlAction(label, false, "Failed to set manual mode"));
                setError("Failed to set actuator manual mode");
            }
        },
        [fetchSystemStatusPerDevice]
    );

    const stopActuator = useCallback(
        async (actuatorId: number) => {
            const label = `Actuator ${actuatorId} STOP`;
            try {
                await systemService.stopActuator(actuatorId);
                appendAction(createControlAction(label, true, "Door stopped"));
                await fetchSystemStatusPerDevice();
            } catch {
                appendAction(createControlAction(label, false, "Failed to stop door"));
                setError("Failed to stop actuator");
            }
        },
        [fetchSystemStatusPerDevice]
    );

    const updateSystemThresholds =
        useCallback(
            async (
                device_id: number,
                newThresholds: Partial<Thresholds>
            ) => {

                try {
                    await systemService.updateThresholds(
                        device_id,
                        newThresholds
                    );

                    appendAction(
                        createControlAction(
                            `Update Thresholds (Device ${device_id})`,
                            true,
                            'Thresholds updated'
                        )
                    );

                    await fetchSystemStatusPerDevice();

                } catch {
                    setError('Failed to update thresholds');
                }
            },
            [fetchSystemStatusPerDevice]
        );

    const resolveAlert = useCallback((alertId: string) => {
        setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, resolved: true } : a));
    }, []);

    // Hardware Detection Actions
    const processDetectionResult = useCallback(async (
        detectionResultId: number,
        location: string,
        cameraSource?: string,
        confidenceThreshold: number = 0.5
    ) => {
        try {
            const result = await hardwareDetectionService.processDetectionResult(
                detectionResultId,
                location,
                cameraSource,
                confidenceThreshold
            );
            setHardwareDetections(prev => {
                const seen = new Set(prev.map(d => d.id));
                return [...prev, ...result.filter(r => !seen.has(r.id))];
            });
            appendAction(createControlAction('Process Detection', true, `Processed ${result.length} detections`));

            // Refresh location status after processing
            await fetchLocationStatus(location);
        } catch (err) {
            appendAction(createControlAction('Process Detection', false, 'Failed to process detection'));
            setError('Failed to process detection result');
            console.error(err);
        }
    }, [fetchLocationStatus]);

    const validateDetection = useCallback(async (detectionId: number, isValid: boolean, notes?: string) => {
        try {
            const result = await hardwareDetectionService.validateDetection(detectionId, {
                is_validated: isValid,
                validation_notes: notes,
            });

            setHardwareDetections(prev =>
                prev.map(d => d.id === detectionId ? result : d)
            );

            appendAction(createControlAction(
                'Validate Detection',
                true,
                `Detection ${isValid ? 'validated' : 'rejected'}`
            ));
        } catch (err) {
            appendAction(createControlAction('Validate Detection', false, 'Failed to validate detection'));
            setError('Failed to validate detection');
            console.error(err);
        }
    }, []);

    const syncLocationInventory = useCallback(async (location: string) => {
        try {
            const result = await hardwareDetectionService.syncLocationInventory(location);
            appendAction(createControlAction('Sync Inventory', true, `Synced ${result.length} items`));

            // Refresh location status after sync
            await fetchLocationStatus(location);
        } catch (err) {
            appendAction(createControlAction('Sync Inventory', false, 'Failed to sync inventory'));
            setError('Failed to sync location inventory');
            console.error(err);
        }
    }, [fetchLocationStatus]);

    const setupLocationInventory = useCallback(async (location: string) => {
        try {
            await hardwareDetectionService.setupLocationInventory(location);
            appendAction(createControlAction('Setup Inventory', true, 'Location inventory setup completed'));

            // Refresh location status after setup
            await fetchLocationStatus(location);
        } catch (err) {
            appendAction(createControlAction('Setup Inventory', false, 'Failed to setup inventory'));
            setError('Failed to setup location inventory');
            console.error(err);
        }
    }, [fetchLocationStatus]);

    // WebSocket Connection Management
    // WebSocket Connection Management
    const connectHardwareWebSocket = useCallback((locations: string[] = []) => {
        // Ref (not state) so the guard is never stale
        if (!cameraEnabled || wsConnectedRef.current) return;
        wsConnectedRef.current = true;

        try {
            hardwareDetectionService.connectWebSocket({
                locations,
                onMessage: (message) => {
                    switch (message.type) {
                        case 'ping':
                            hardwareDetectionService.sendWebSocketMessage({ type: 'pong' });
                            break;

                        case 'connection_established':
                            break;

                        case 'bulk_detections_created':
                        case 'detection_processed':
                            setHardwareDetections(prev => {
                                const seen = new Set(prev.map(d => d.id));
                                const incoming = (message.data ?? []).filter((d: HardwareDetectionResponse) => !seen.has(d.id));
                                return [...incoming, ...prev];
                            });
                            break;

                        case 'detection_validated':
                        case 'detection_updated':
                        case 'detection_update':
                            setHardwareDetections(prev => {
                                const updated = prev.map(d =>
                                    d.id === message.data.id ? { ...d, ...message.data } : d
                                );
                                return updated.some(d => d.id === message.data.id)
                                    ? updated
                                    : [...updated, message.data];
                            });
                            break;

                        case 'location_status_update':
                        case 'location_status_changed':
                        case 'location_status':
                        case 'initial_location_status': {
                            const loc = message.location ?? message.data?.location;
                            if (loc && message.data) {
                                setLocationStatus(prev => ({ ...prev, [loc]: message.data }));
                            }
                            break;
                        }

                        case 'new_detection':
                            setHardwareDetections(prev => [message.data, ...prev]);
                            setAlerts(prev => [...prev, {
                                id: `detection-${message.data.id}-${Date.now()}`,
                                type: 'info',
                                message: `New ${message.data.hardware_type} detected at ${message.data.location}`,
                                timestamp: new Date().toISOString(),
                                resolved: false,
                            }]);
                            break;

                        case 'inventory_updated':
                        case 'hydro_device_matched':
                        case 'stats_updated':
                        case 'stats':
                        case 'error':
                        default:
                            console.debug('Unhandled hardware detection message type:', message.type);
                    }
                },
                onOpen: () => {
                    setIsWebSocketConnected(true);
                },
                onError: (error) => {
                    wsConnectedRef.current = false;
                    setError('Hardware detection WebSocket error');
                    console.error('Hardware detection WebSocket error:', error);
                },
                onClose: () => {
                    wsConnectedRef.current = false;
                    setIsWebSocketConnected(false);
                }
            });
        } catch (err) {
            wsConnectedRef.current = false;
            setError('Failed to connect hardware detection WebSocket');
            console.error(err);
        }
    }, [cameraEnabled]);

    const disconnectHardwareWebSocket = useCallback(() => {
        wsConnectedRef.current = false;
        hardwareDetectionService.disconnectWebSocket();
        setIsWebSocketConnected(false);
    }, []);


    // --- Extended Hardware Detection Actions ---
    const createHardwareDetection = useCallback(async (data: HardwareDetectionCreate) => {
        try {
            const result = await hardwareDetectionService.createDetection(data);
            setHardwareDetections(prev => [...prev, result]);
            appendAction(createControlAction('Create Detection', true, 'Detection created'));
            return result;
        } catch (err) {
            appendAction(createControlAction('Create Detection', false, 'Failed to create detection'));
            setError('Failed to create detection');
            console.error(err);
            return null;
        }
    }, []);

    const createBulkHardwareDetections = useCallback(async (data: BulkHardwareDetectionCreate) => {
        try {
            const results = await hardwareDetectionService.createBulkDetections(data);
            setHardwareDetections(prev => [...prev, ...results]);
            appendAction(createControlAction('Create Bulk Detections', true, `${results.length} detections created`));
            return results;
        } catch (err) {
            appendAction(createControlAction('Create Bulk Detections', false, 'Failed to create bulk detections'));
            setError('Failed to create bulk detections');
            console.error(err);
            return [];
        }
    }, []);

    const createLocationInventory = useCallback(async (data: LocationHardwareInventoryCreate) => {
        try {
            const result = await hardwareDetectionService.createLocationInventory(data);
            appendAction(createControlAction('Create Location Inventory', true, 'Location inventory created'));
            return result;
        } catch (err) {
            appendAction(createControlAction('Create Location Inventory', false, 'Failed to create location inventory'));
            setError('Failed to create location inventory');
            console.error(err);
            return null;
        }
    }, []);

    const updateLocationInventory = useCallback(async (id: number, data: LocationHardwareInventoryUpdate) => {
        try {
            const result = await hardwareDetectionService.updateLocationInventory(id, data);
            appendAction(createControlAction('Update Location Inventory', true, 'Location inventory updated'));
            return result;
        } catch (err) {
            appendAction(createControlAction('Update Location Inventory', false, 'Failed to update location inventory'));
            setError('Failed to update location inventory');
            console.error(err);
            return null;
        }
    }, []);

    const fetchHardwareStats = useCallback(async () => {
        try {
            return await hardwareDetectionService.getStats();
        } catch (err) {
            setError('Failed to fetch hardware stats');
            console.error(err);
            return null;
        }
    }, []);

    const fetchHardwareTypeMapping = useCallback(async () => {
        try {
            return await hardwareDetectionService.getHardwareTypeMapping();
        } catch (err) {
            setError('Failed to fetch hardware type mapping');
            console.error(err);
            return {};
        }
    }, []);

    const fetchHydroLocations = useCallback(async () => {
        try {
            return await hardwareDetectionService.getHydroLocations();
        } catch (err) {
            setError('Failed to fetch hydro locations');
            console.error(err);
            return [];
        }
    }, []);

    const fetchLocationHealthReport = useCallback(async (location: string) => {
        try {
            return await hardwareDetectionService.getLocationHealthReport(location);
        } catch (err) {
            setError(`Failed to fetch health report for location: ${location}`);
            console.error(err);
            return null;
        }
    }, []);

    const fetchCameraSourcesByLocation = useCallback(async (location: string) => {
        try {
            return await hardwareDetectionService.getCameraSourcesByLocation(location);
        } catch (err) {
            setError(`Failed to fetch camera sources for ${location}`);
            console.error(err);
            return [];
        }
    }, []);

    const validateLocationHardware = useCallback(async (location: string, hoursBack: number = 24) => {
        try {
            return await hardwareDetectionService.validateLocationHardware(location, hoursBack);
        } catch (err) {
            setError(`Failed to validate hardware for ${location}`);
            console.error(err);
            return null;
        }
    }, []);

    const fetchCameraPlacementSuggestions = useCallback(async () => {
        try {
            return await hardwareDetectionService.getCameraPlacementSuggestions();
        } catch (err) {
            setError('Failed to fetch camera placement suggestions');
            console.error(err);
            return [];
        }
    }, []);


    const refreshData = useCallback((includeHardwareDetection: boolean = false, location?: string) => {
        fetchSystemStatusPerDevice();
        fetchSensorData();

        if (includeHardwareDetection && cameraEnabled) {
            fetchHardwareDetections(location);
            fetchDetectionSummaries(location);
            if (location) {
                fetchLocationStatus(location);
            }
        }
    }, [fetchSystemStatusPerDevice, fetchSensorData, fetchHardwareDetections, fetchDetectionSummaries, fetchLocationStatus, cameraEnabled]);

    useEffect(() => {
        if (!enabled) {
            // Logged out or module off: do not keep the previous session's data.
            setDeviceStatusList([]);
            setSensorData([]);
            setAlerts([]);
            setControlActions([]);
            setError(null);
            setLoading(false);
            return;
        }

        const init = async () => {
            setLoading(true);
            try {
                await Promise.all([
                    fetchSystemStatusPerDevice(),
                    fetchSensorData(),
                    // Hardware detection endpoints need the camera module.
                    ...(cameraEnabled
                        ? [fetchAvailableLocations(), fetchHardwareTypes(), fetchConditionStatuses()]
                        : []),
                ]);
            } catch {
                setError('Failed to load initial data');
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [enabled, cameraEnabled, fetchSystemStatusPerDevice, fetchSensorData, fetchAvailableLocations, fetchHardwareTypes, fetchConditionStatuses]);

    useEffect(() => {
        // Only poll when logged in and devices exist
        if (!enabled || deviceStatusList.length === 0) return;

        const interval = setInterval(() => refreshData(false), 5000);
        return () => clearInterval(interval);
    }, [enabled, deviceStatusList.length, refreshData]);


    useEffect(() => {
        if (cameraEnabled) return;
        disconnectHardwareWebSocket();
        setHardwareDetections([]);
        setLocationStatus({});
        setDetectionSummaries([]);
        setAvailableLocations([]);
    }, [cameraEnabled, disconnectHardwareWebSocket]);

    // Cleanup WebSocket on unmount
    useEffect(() => {
        return () => {
            disconnectHardwareWebSocket();
        };
    }, [disconnectHardwareWebSocket]);

    return {
        // Original hydro system data
        deviceStatusList,
        sensorData,
        alerts,
        controlActions,
        loading,
        error,

        // Hardware detection data
        hardwareDetections,
        locationStatus,
        detectionSummaries,
        availableLocations,
        hardwareTypes,
        conditionStatuses,
        isWebSocketConnected,

        actions: {
            // Original hydro system actions
            startSystemScheduler,
            stopSystemScheduler,
            restartSystemScheduler,
            setActuatorManualMode,
            stopActuator,
            updateSystemThresholds,
            resolveAlert,
            getDeviceThresholds,
            fetchActuatorsByDevice,
            refreshData,
            updateActuator,
            patchActuator,
            deleteActuator,

            // Hardware detection actions
            fetchHardwareDetections,
            fetchLocationStatus,
            fetchDetectionSummaries,
            fetchAvailableLocations,
            fetchHardwareTypes,
            fetchConditionStatuses,
            processDetectionResult,
            validateDetection,
            syncLocationInventory,
            setupLocationInventory,
            connectHardwareWebSocket,
            disconnectHardwareWebSocket,
            createHardwareDetection,
            createBulkHardwareDetections,
            createLocationInventory,
            updateLocationInventory,
            fetchHardwareStats,
            fetchHardwareTypeMapping,
            fetchHydroLocations,
            fetchLocationHealthReport,
            fetchCameraSourcesByLocation,
            validateLocationHardware,
            fetchCameraPlacementSuggestions,
        },
    };
};