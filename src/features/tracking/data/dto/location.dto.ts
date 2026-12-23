import { isRecord, unwrapData } from '@/core/api/types';
import type { LocationRecord } from '@/core/database/database.types';
import type { BatchAcknowledgement } from '@/core/synchronization/sync.types';

/**
 * Telemetry ingestion payload — UNCONFIRMED CONTRACT.
 *
 * ⚠️ `backend-architecture.md` §11 lists "Tracking and GPS endpoints",
 * "Geolocation ingestion" and "Vehicle telemetry endpoints" as not documented,
 * and §12 names `postman_collection.json` as the source of truth — a file that
 * is not in this repository. Nothing here is an invented contract presented as
 * fact: the request body below mirrors the explicitly *illustrative* example in
 * `system-architecture.md` §12.5, and it is only ever sent when an operator
 * supplies a real endpoint through `EXPO_PUBLIC_TRACKING_SYNC_PATH`.
 *
 * This module is deliberately the ONLY place that needs to change once the
 * backend contract is published.
 */

export interface LocationBatchItemDto {
  readonly id: string;
  readonly vehicleId: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracy: number | null;
  readonly speed: number | null;
  readonly heading: number | null;
  readonly altitude: number | null;
  readonly recordedAt: string;
}

export interface LocationBatchRequestDto {
  readonly locations: readonly LocationBatchItemDto[];
}

/**
 * Maps stored records to the request body.
 *
 * `recordedAt` carries the original capture instant in UTC, never the
 * transmission time — §12.6 requires preserving it across retries. Local
 * bookkeeping columns (`syncStatus`, `retryCount`) are not transmitted: they are
 * device state and the backend has no use for them.
 */
export function toLocationBatchRequest(
  records: readonly LocationRecord[]
): LocationBatchRequestDto {
  return {
    locations: records.map((record) => ({
      id: record.id,
      vehicleId: record.vehicleId,
      latitude: record.latitude,
      longitude: record.longitude,
      accuracy: record.accuracy,
      speed: record.speed,
      heading: record.heading,
      altitude: record.altitude,
      recordedAt: record.recordedAt,
    })),
  };
}

function collectIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const ids: string[] = [];

  for (const entry of value) {
    if (typeof entry === 'string') {
      ids.push(entry);
      continue;
    }

    // Tolerate `[{ id: "..." }]` as well as `["..."]`.
    if (isRecord(entry) && typeof entry.id === 'string') {
      ids.push(entry.id);
    }
  }

  return ids;
}

/**
 * Interprets an ingestion response.
 *
 * Because the response shape is unconfirmed, this reads per-record results when
 * the backend provides them under any of the plausible keys, and otherwise falls
 * back to treating a successful HTTP status as a whole-batch acknowledgement.
 *
 * The fallback is sound only because the caller restricts it to 2xx responses:
 * `acknowledgedAll` is never inferred from an error or from an empty body with a
 * non-success status. When the backend does enumerate results, the enumeration
 * wins — which is what keeps partial acknowledgement honest (§12.5).
 */
export function parseLocationBatchResponse(
  payload: unknown,
  submittedIds: readonly string[]
): BatchAcknowledgement {
  const data = unwrapData(payload);

  if (!isRecord(data)) {
    return { acceptedIds: [], rejectedIds: [], acknowledgedAll: true };
  }

  const acceptedIds = collectIds(
    data.accepted ?? data.accepted_ids ?? data.acceptedIds ?? data.synced ?? data.stored
  );

  const rejectedIds = collectIds(
    data.rejected ?? data.rejected_ids ?? data.rejectedIds ?? data.invalid ?? data.errors
  );

  if (acceptedIds.length === 0 && rejectedIds.length === 0) {
    // No per-record detail: trust the HTTP status, which the caller verified.
    return { acceptedIds: [], rejectedIds: [], acknowledgedAll: true };
  }

  const submitted = new Set(submittedIds);

  return {
    acceptedIds: acceptedIds.filter((id) => submitted.has(id)),
    rejectedIds: rejectedIds.filter((id) => submitted.has(id)),
    acknowledgedAll: false,
  };
}
