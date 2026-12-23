import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { isApiError, toUserMessage } from '@/core/api/errors';

import { vehicleRepository } from '../../data/repositories/vehicle.repository.impl';
import type { NewVehicle, VehicleQuery } from '../../domain/entities/vehicle';
import {
  createVehicle,
  VehicleValidationError,
  type NewVehicleField,
} from '../../domain/usecases/createVehicle';
import { getVehicleById } from '../../domain/usecases/getVehicleById';
import { getVehicles } from '../../domain/usecases/getVehicles';

/**
 * Server-state hooks for vehicles.
 *
 * Screens consume these rather than calling the repository directly, and the
 * repository is reached only through use cases, per the flow in
 * `docs/references/networking.md` §7.
 */

export const vehicleKeys = {
  all: ['vehicles'] as const,
  list: (query: VehicleQuery) => ['vehicles', 'list', query] as const,
  detail: (vehicleId: string) => ['vehicles', 'detail', vehicleId] as const,
};

export function useVehicles(query: VehicleQuery = {}) {
  return useQuery({
    queryKey: vehicleKeys.list(query),
    queryFn: () => getVehicles(vehicleRepository, query),
  });
}

export function useVehicle(vehicleId: string | null) {
  return useQuery({
    queryKey: vehicleKeys.detail(vehicleId ?? ''),
    queryFn: () => getVehicleById(vehicleRepository, vehicleId as string),
    enabled: typeof vehicleId === 'string' && vehicleId.length > 0,
  });
}

/**
 * Creates a vehicle and invalidates every cached vehicle query, so the fleet
 * list reflects the new record even when the 201 body cannot be parsed.
 */
export function useCreateVehicle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewVehicle) => createVehicle(vehicleRepository, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vehicleKeys.all });
    },
  });
}

export interface MutationErrorDescription {
  message: string;
  /** Field to highlight, when the failure can be attributed to one. */
  field: NewVehicleField | null;
}

/**
 * Turns a failed creation into form feedback.
 *
 * A 409 is the documented duplicate-plate conflict (§5.2), so it is attributed
 * to the plate field instead of being shown as a generic error.
 */
export function describeCreateVehicleError(error: unknown): MutationErrorDescription {
  if (error instanceof VehicleValidationError) {
    return { message: error.message, field: error.field };
  }

  if (isApiError(error) && error.kind === 'conflict') {
    return {
      message: 'Ya existe un vehículo con esa placa en tu empresa.',
      field: 'plate',
    };
  }

  return { message: toUserMessage(error), field: null };
}
