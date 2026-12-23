import * as Location from 'expo-location';

import type { LocationPermissionResult, PermissionState } from './location.types';

/**
 * Location permission handling.
 *
 * Foreground and background permissions are requested separately, and every
 * outcome documented in `docs/references/geolocation.md` §4 is represented:
 * granted, denied, permanently denied, and location services switched off.
 * Nothing here assumes a permission is already granted.
 */

function toPermissionState(response: Location.LocationPermissionResponse): PermissionState {
  if (response.granted) {
    return 'granted';
  }

  if (response.status === Location.PermissionStatus.UNDETERMINED) {
    return 'undetermined';
  }

  // Denied and the system will not prompt again — only Settings can change it.
  return response.canAskAgain ? 'denied' : 'blocked';
}

/** Reads the current foreground permission without prompting the user. */
export async function getForegroundPermission(): Promise<LocationPermissionResult> {
  const servicesEnabled = await Location.hasServicesEnabledAsync();

  if (!servicesEnabled) {
    return { state: 'servicesDisabled', canAskAgain: false };
  }

  const response = await Location.getForegroundPermissionsAsync();
  return { state: toPermissionState(response), canAskAgain: response.canAskAgain };
}

/**
 * Prompts for foreground location access.
 *
 * Call this only after the user has acted on something that explains why
 * tracking needs their location (`security.md` §10): the screen states the
 * purpose before this runs.
 */
export async function requestForegroundPermission(): Promise<LocationPermissionResult> {
  const servicesEnabled = await Location.hasServicesEnabledAsync();

  if (!servicesEnabled) {
    return { state: 'servicesDisabled', canAskAgain: false };
  }

  const response = await Location.requestForegroundPermissionsAsync();
  return { state: toPermissionState(response), canAskAgain: response.canAskAgain };
}

export function describePermissionState(state: PermissionState): string {
  switch (state) {
    case 'granted':
      return 'Permiso de ubicación concedido.';
    case 'denied':
      return 'Necesitamos acceso a la ubicación para registrar el recorrido del vehículo.';
    case 'blocked':
      return 'El permiso de ubicación está bloqueado. Habilítalo desde los ajustes del sistema.';
    case 'servicesDisabled':
      return 'Los servicios de ubicación están desactivados en el dispositivo.';
    case 'undetermined':
      return 'Se solicitará acceso a la ubicación para iniciar el seguimiento.';
  }
}
