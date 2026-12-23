import { apiClient } from '@/core/api/axios';
import { createApiError } from '@/core/api/errors';
import { IS_TRACKING_SYNC_CONFIGURED, TRACKING_SYNC_PATH } from '@/core/config/env';
import type { LocationRecord } from '@/core/database/database.types';
import type { BatchAcknowledgement, LocationUploader } from '@/core/synchronization/sync.types';

import { parseLocationBatchResponse, toLocationBatchRequest } from '../dto/location.dto';

/**
 * Uploader implementation for batches of GPS locations.
 *
 * It satisfies the `LocationUploader` port, which is how the synchronization
 * core stays independent of both Axios and this still-unconfirmed contract.
 *
 * `isConfigured` is false unless `EXPO_PUBLIC_TRACKING_SYNC_PATH` is supplied.
 * While it is false the service never calls `upload`, so no request is ever
 * fired at a guessed endpoint — and captured locations simply stay queued.
 */
export const locationUploader: LocationUploader = {
  get isConfigured() {
    return IS_TRACKING_SYNC_CONFIGURED;
  },

  async upload(records: readonly LocationRecord[]): Promise<BatchAcknowledgement> {
    if (!TRACKING_SYNC_PATH) {
      // Defensive: the service checks `isConfigured` first, but this must never
      // silently post to a wrong URL if that check is ever bypassed.
      throw createApiError('unknown', 'Tracking ingestion endpoint is not configured');
    }

    const response = await apiClient.post(TRACKING_SYNC_PATH, toLocationBatchRequest(records), {
      // Restricted to 2xx (which still admits a 207-style partial response, to
      // be read from the body). This is what entitles the parser to fall back
      // to "whole batch acknowledged" when the body carries no per-record
      // detail: anything outside 2xx is raised as an ApiError instead.
      validateStatus: (status) => status >= 200 && status < 300,
    });

    return parseLocationBatchResponse(
      response.data,
      records.map((record) => record.id)
    );
  },
};
