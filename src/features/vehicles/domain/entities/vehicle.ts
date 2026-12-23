/**
 * Vehicle domain entity.
 *
 * Fields are limited to those documented in `backend-architecture.md` §5.2 and
 * §5.4. No additional attributes are invented, and the full vehicle response DTO
 * is still listed as unconfirmed in §11.
 */

export const VEHICLE_STATUSES = ['active', 'inactive', 'maintenance'] as const;

export type VehicleStatus = (typeof VEHICLE_STATUSES)[number];

export interface Vehicle {
  id: string;
  plate: string;
  brand?: string;
  model?: string;
  year?: number;
  vin?: string;
  status: VehicleStatus;
}

export function isVehicleStatus(value: unknown): value is VehicleStatus {
  return typeof value === 'string' && (VEHICLE_STATUSES as readonly string[]).includes(value);
}

/** Plate length limits documented in `backend-architecture.md` §5.2. */
export const PLATE_MIN_LENGTH = 4;
export const PLATE_MAX_LENGTH = 20;

/**
 * Payload for creating a vehicle.
 *
 * `status` is deliberately absent: §5.2 states new vehicles are created with
 * `active` status and that the client must not send one.
 */
export interface NewVehicle {
  readonly plate: string;
  readonly brand?: string;
  readonly model?: string;
  readonly year?: number;
  readonly vin?: string;
}

/**
 * Uppercases and trims a plate, collapsing runs of whitespace.
 *
 * Inner separators are preserved rather than stripped: the backend only
 * constrains the length, so removing characters could change a valid plate.
 */
export function normalizePlate(plate: string): string {
  return plate.trim().replace(/\s+/g, ' ').toUpperCase();
}

export function describeVehicleStatus(status: VehicleStatus): string {
  switch (status) {
    case 'active':
      return 'Activo';
    case 'inactive':
      return 'Inactivo';
    case 'maintenance':
      return 'En mantenimiento';
  }
}

/** A vehicle is trackable only while it is in service. */
export function canTrackVehicle(vehicle: Vehicle): boolean {
  return vehicle.status === 'active';
}

/** Human-readable descriptor, for example "Volvo FH16 (2022)". */
export function describeVehicleModel(vehicle: Vehicle): string {
  const parts = [vehicle.brand, vehicle.model].filter(
    (part): part is string => typeof part === 'string' && part.length > 0
  );

  const label = parts.join(' ');

  if (vehicle.year) {
    return label.length > 0 ? `${label} (${vehicle.year})` : `${vehicle.year}`;
  }

  return label.length > 0 ? label : 'Sin información de modelo';
}

/** Maximum allowed by the backend (`backend-architecture.md` §5.1). */
export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

export interface VehicleQuery {
  page?: number;
  pageSize?: number;
  status?: VehicleStatus;
  plate?: string;
  fleetId?: string;
}

export interface VehiclePage {
  readonly items: readonly Vehicle[];
  /**
   * Inferred, not reported: the pagination response structure is unconfirmed
   * (§11), so a full page is taken to mean "there may be more".
   */
  readonly hasMore: boolean;
  readonly page: number;
}
