import { create } from 'zustand';

import {
  DEFAULT_TRACKING_CONFIG,
  LocationError,
  type Coordinates,
  type PermissionState,
} from '@/core/geolocation/location.types';
import {
  getForegroundPermission,
  requestForegroundPermission,
} from '@/core/geolocation/location.permissions';
import {
  getCurrentCoordinates,
  watchCoordinates,
  type LocationSubscription,
} from '@/core/geolocation/location.service';
import { trackingRepository } from '@/features/tracking/data/repositories/tracking.repository.impl';
import { captureLocation } from '@/features/tracking/domain/usecases/captureLocation';

import { useAuthStore } from './auth.slice';

/**
 * Tracking session state.
 *
 * The GPS subscription is owned by the store rather than by a screen, so that
 * switching tabs does not stop an active tracking session. It is deliberately
 * held outside the reactive state: it is a resource handle, not UI data.
 *
 * Only one subscription can exist at a time — `geolocation.md` §8 warns against
 * duplicate subscriptions, which silently double battery usage.
 */

let subscription: LocationSubscription | null = null;

interface TrackingState {
  selectedVehicleId: string | null;
  selectedVehiclePlate: string | null;
  isTracking: boolean;
  isStarting: boolean;
  permission: PermissionState | null;
  lastCoordinates: Coordinates | null;
  lastCapturedAt: string | null;
  /** Fixes stored during the current session. */
  sessionCaptureCount: number;
  /** Fixes rejected by validation, surfaced so a bad signal is visible. */
  invalidFixCount: number;
  error: string | null;

  selectVehicle: (vehicleId: string | null, plate: string | null) => void;
  checkPermission: () => Promise<PermissionState>;
  requestPermission: () => Promise<PermissionState>;
  startTracking: () => Promise<void>;
  stopTracking: () => void;
  clearError: () => void;
}

function describeLocationError(error: unknown): string {
  if (error instanceof LocationError) {
    switch (error.reason) {
      case 'permission':
        return 'Se requiere permiso de ubicación para iniciar el seguimiento.';
      case 'servicesDisabled':
        return 'Activa los servicios de ubicación del dispositivo.';
      case 'invalidData':
        return 'La señal GPS no es válida todavía. Espera unos segundos.';
      case 'unavailable':
        return 'No se pudo obtener una señal GPS.';
    }
  }

  return 'No se pudo iniciar el seguimiento.';
}

export const useTrackingStore = create<TrackingState>((set, get) => ({
  selectedVehicleId: null,
  selectedVehiclePlate: null,
  isTracking: false,
  isStarting: false,
  permission: null,
  lastCoordinates: null,
  lastCapturedAt: null,
  sessionCaptureCount: 0,
  invalidFixCount: 0,
  error: null,

  selectVehicle(vehicleId, plate) {
    // Changing vehicle mid-session would attribute later fixes to the wrong
    // vehicle, so the running session is stopped first.
    if (get().isTracking && vehicleId !== get().selectedVehicleId) {
      get().stopTracking();
    }

    set({ selectedVehicleId: vehicleId, selectedVehiclePlate: plate, error: null });
  },

  async checkPermission() {
    const result = await getForegroundPermission();
    set({ permission: result.state });
    return result.state;
  },

  async requestPermission() {
    const result = await requestForegroundPermission();
    set({ permission: result.state });
    return result.state;
  },

  async startTracking() {
    const state = get();

    if (state.isTracking || state.isStarting) {
      return;
    }

    const identityKey = useAuthStore.getState().user?.identityKey ?? null;
    const vehicleId = state.selectedVehicleId;

    if (!identityKey) {
      set({ error: 'Tu sesión expiró. Inicia sesión nuevamente.' });
      return;
    }

    if (!vehicleId) {
      set({ error: 'Selecciona un vehículo antes de iniciar el seguimiento.' });
      return;
    }

    set({ isStarting: true, error: null });

    try {
      let permission = await get().checkPermission();

      if (permission === 'undetermined' || permission === 'denied') {
        permission = await get().requestPermission();
      }

      if (permission !== 'granted') {
        set({
          isStarting: false,
          error:
            permission === 'servicesDisabled'
              ? 'Activa los servicios de ubicación del dispositivo.'
              : 'Se requiere permiso de ubicación para registrar el recorrido.',
        });
        return;
      }

      // Show a position immediately instead of an empty screen while the first
      // watch update arrives.
      try {
        const initial = await getCurrentCoordinates(DEFAULT_TRACKING_CONFIG);
        set({ lastCoordinates: initial });
      } catch {
        // A missing first fix is not fatal: the subscription may still deliver.
      }

      // Guard against a double start racing through the awaits above.
      subscription?.remove();

      subscription = await watchCoordinates(DEFAULT_TRACKING_CONFIG, {
        onLocation: (coordinates) => {
          void handleFix(coordinates, identityKey, vehicleId);
        },
        onInvalid: () => {
          set((current) => ({ invalidFixCount: current.invalidFixCount + 1 }));
        },
      });

      set({
        isTracking: true,
        isStarting: false,
        sessionCaptureCount: 0,
        invalidFixCount: 0,
      });
    } catch (error) {
      subscription?.remove();
      subscription = null;
      set({ isTracking: false, isStarting: false, error: describeLocationError(error) });
    }
  },

  stopTracking() {
    subscription?.remove();
    subscription = null;
    set({ isTracking: false, isStarting: false });
  },

  clearError() {
    set({ error: null });
  },
}));

/**
 * Persists one fix.
 *
 * Storage happens before anything else and does not depend on connectivity —
 * this is the offline-first guarantee at its narrowest point. Transmission is
 * never attempted here; the synchronization service drains the queue on its own
 * schedule.
 */
async function handleFix(
  coordinates: Coordinates,
  identityKey: string,
  vehicleId: string
): Promise<void> {
  try {
    const record = await captureLocation(trackingRepository, {
      identityKey,
      vehicleId,
      coordinates,
    });

    // Position and counter are published together, in one update.
    useTrackingStore.setState((current) => ({
      lastCoordinates: coordinates,
      lastCapturedAt: record.recordedAt,
      sessionCaptureCount: current.sessionCaptureCount + 1,
    }));
  } catch {
    // A failed local write must be visible: silently dropping a fix would be
    // real data loss, unlike a failed upload.
    useTrackingStore.setState({
      error: 'No se pudo guardar la última ubicación en el dispositivo.',
    });
  }
}

/**
 * Ends any tracking session when the session ends, so that fixes can never be
 * captured without an owner or attributed to the next account that signs in.
 */
useAuthStore.subscribe((state) => {
  if (state.status !== 'authenticated' && useTrackingStore.getState().isTracking) {
    useTrackingStore.getState().stopTracking();
  }
});
