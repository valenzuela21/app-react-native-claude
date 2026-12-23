import {
  normalizePlate,
  PLATE_MAX_LENGTH,
  PLATE_MIN_LENGTH,
  type NewVehicle,
  type Vehicle,
} from '../entities/vehicle';
import type { VehicleRepository } from '../repositories/vehicle.repository';

/**
 * Vehicle creation use case.
 *
 * Validation mirrors exactly what `backend-architecture.md` §5.2 documents:
 * `plate` is the only mandatory field and must be 4–20 characters. Uniqueness
 * is enforced by the backend (409) and is not guessed at locally. No other rule
 * is invented, per `security.md` §9.
 *
 * The company is never part of the payload: the token determines the tenant
 * (§7).
 */

export type NewVehicleField = 'plate' | 'brand' | 'model' | 'year' | 'vin';

export class VehicleValidationError extends Error {
  readonly field: NewVehicleField;

  constructor(field: NewVehicleField, message: string) {
    super(message);
    this.name = 'VehicleValidationError';
    this.field = field;
  }
}

/** Local typo guard for the optional year. The backend documents no range. */
const MIN_PLAUSIBLE_YEAR = 1900;

function optionalText(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

export function validateNewVehicle(input: NewVehicle): NewVehicle {
  const plate = normalizePlate(input.plate);

  if (plate.length === 0) {
    throw new VehicleValidationError('plate', 'Ingresa la placa del vehículo.');
  }

  if (plate.length < PLATE_MIN_LENGTH || plate.length > PLATE_MAX_LENGTH) {
    throw new VehicleValidationError(
      'plate',
      `La placa debe tener entre ${PLATE_MIN_LENGTH} y ${PLATE_MAX_LENGTH} caracteres.`
    );
  }

  const year = input.year;

  if (year !== undefined) {
    const maxPlausibleYear = new Date().getFullYear() + 1;

    if (!Number.isInteger(year) || year < MIN_PLAUSIBLE_YEAR || year > maxPlausibleYear) {
      throw new VehicleValidationError(
        'year',
        `Ingresa un año entre ${MIN_PLAUSIBLE_YEAR} y ${maxPlausibleYear}.`
      );
    }
  }

  return {
    plate,
    brand: optionalText(input.brand),
    model: optionalText(input.model),
    year,
    // VINs are conventionally uppercase; no length rule is imposed because the
    // backend documents none.
    vin: optionalText(input.vin)?.toUpperCase(),
  };
}

export async function createVehicle(
  repository: VehicleRepository,
  input: NewVehicle
): Promise<Vehicle | null> {
  return repository.createVehicle(validateNewVehicle(input));
}
