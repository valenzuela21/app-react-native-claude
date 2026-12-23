import { ContractError } from '@/core/api/errors';
import {
  findRecordArray,
  isRecord,
  readFirstNumber,
  readFirstString,
  unwrapData,
} from '@/core/api/types';

import {
  isVehicleStatus,
  type NewVehicle,
  type Vehicle,
  type VehicleStatus,
} from '../../domain/entities/vehicle';

/**
 * Vehicle response parsers.
 *
 * The vehicle response DTO and the pagination envelope are both unconfirmed
 * (`backend-architecture.md` §11), so this parser:
 *  - requires only `id` and `plate`, the two fields the API contract guarantees;
 *  - accepts snake_case and camelCase without committing to either;
 *  - locates the item array inside any of the common list envelopes;
 *  - skips unparseable items rather than failing a whole page.
 */

/** New vehicles are created `active` and the client must not send a status. */
const DEFAULT_STATUS: VehicleStatus = 'active';

export function parseVehicle(payload: unknown): Vehicle {
  if (!isRecord(payload)) {
    throw new ContractError('vehicle', 'Vehicle payload had an unexpected shape');
  }

  const id = readFirstString(payload, ['id', 'vehicle_id', 'vehicleId', 'uuid']);
  const plate = readFirstString(payload, ['plate', 'license_plate', 'licensePlate']);

  if (!id) {
    throw new ContractError('id', 'Vehicle payload contained no identifier');
  }

  if (!plate) {
    throw new ContractError('plate', 'Vehicle payload contained no plate');
  }

  const rawStatus = readFirstString(payload, ['status', 'vehicle_status', 'vehicleStatus']);
  const year = readFirstNumber(payload, ['year', 'model_year', 'modelYear']);

  return {
    id,
    plate,
    brand: readFirstString(payload, ['brand', 'make']) ?? undefined,
    model: readFirstString(payload, ['model']) ?? undefined,
    year: year !== null ? year : undefined,
    vin: readFirstString(payload, ['vin', 'chassis_number', 'chassisNumber']) ?? undefined,
    status: isVehicleStatus(rawStatus) ? rawStatus : DEFAULT_STATUS,
  };
}

export function parseVehicleResponse(payload: unknown): Vehicle {
  const data = unwrapData(payload);
  const source = isRecord(data) && isRecord(data.vehicle) ? data.vehicle : data;
  return parseVehicle(source);
}

export function parseVehicleListResponse(payload: unknown): Vehicle[] {
  const data = unwrapData(payload);
  const items = findRecordArray(data);

  if (items === null) {
    throw new ContractError('items', 'Vehicle list response had an unexpected shape');
  }

  const vehicles: Vehicle[] = [];

  for (const item of items) {
    try {
      vehicles.push(parseVehicle(item));
    } catch {
      // One malformed row must not blank out the whole fleet list. The row is
      // skipped; the rest of the page still renders.
      continue;
    }
  }

  return vehicles;
}

/**
 * Request body for `POST /vehicles`.
 *
 * Only the five fields documented in §5.2 are emitted, in the snake_case
 * spelling the contract uses. `status` is never sent — §5.2 forbids it — and
 * no company identifier is included, since the token defines the tenant (§7).
 * Empty optionals are omitted rather than sent as empty strings, because the
 * backend's handling of blanks is unconfirmed.
 */
export interface CreateVehicleRequestDto {
  plate: string;
  brand?: string;
  model?: string;
  year?: number;
  vin?: string;
}

export function toCreateVehiclePayload(input: NewVehicle): CreateVehicleRequestDto {
  const payload: CreateVehicleRequestDto = { plate: input.plate };

  if (input.brand !== undefined) payload.brand = input.brand;
  if (input.model !== undefined) payload.model = input.model;
  if (input.year !== undefined) payload.year = input.year;
  if (input.vin !== undefined) payload.vin = input.vin;

  return payload;
}

/** Query string for `GET /vehicles`, using only documented parameter names. */
export function toVehicleListParams(query: {
  page?: number;
  pageSize?: number;
  status?: string;
  plate?: string;
  fleetId?: string;
}): Record<string, string | number> {
  const params: Record<string, string | number> = {};

  if (query.page !== undefined) params.page = query.page;
  if (query.pageSize !== undefined) params.page_size = query.pageSize;
  if (query.status !== undefined) params.status = query.status;
  if (query.plate !== undefined) params.plate = query.plate;
  if (query.fleetId !== undefined) params.fleet_id = query.fleetId;

  return params;
}
