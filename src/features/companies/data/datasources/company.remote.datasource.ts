import { apiClient } from '@/core/api/axios';
import { COMPANY_ENDPOINTS } from '@/core/api/endpoints';

import type { CreateCompanyRequestDto } from '../dto/company.dto';

/**
 * Transport for the company endpoints.
 *
 * Uses the single application HTTP client, so authentication and error
 * normalization stay centralized (`backend-architecture.md` §9).
 */
export const companyRemoteDataSource = {
  async list(params: Record<string, string | number | boolean>): Promise<unknown> {
    const response = await apiClient.get(COMPANY_ENDPOINTS.root, { params });
    return response.data;
  },

  async create(body: CreateCompanyRequestDto): Promise<unknown> {
    const response = await apiClient.post(COMPANY_ENDPOINTS.root, body);
    return response.data;
  },
};
