import { ContractError } from '@/core/api/errors';
import { isRecord, readFirstBoolean, readFirstString, unwrapData } from '@/core/api/types';

import type { Company, NewCompany } from '../../domain/entities/company';

/**
 * Company payload parsers.
 *
 * The company response DTO is unconfirmed (`backend-architecture.md` §11), so
 * this parser requires only `id` and `name`, accepts snake_case and camelCase
 * without committing to either, and treats a missing `is_active` as active —
 * §4.2 states a company is created active and the flag only becomes meaningful
 * once `platform_admin` changes it.
 */

export function parseCompany(payload: unknown): Company {
  if (!isRecord(payload)) {
    throw new ContractError('company', 'Company payload had an unexpected shape');
  }

  const id = readFirstString(payload, ['id', 'company_id', 'companyId', 'uuid']);
  const name = readFirstString(payload, ['name', 'company_name', 'companyName']);

  if (!id) {
    throw new ContractError('id', 'Company payload contained no identifier');
  }

  if (!name) {
    throw new ContractError('name', 'Company payload contained no name');
  }

  return {
    id,
    name,
    taxId: readFirstString(payload, ['tax_id', 'taxId', 'nit']) ?? undefined,
    email: readFirstString(payload, ['email', 'company_email', 'companyEmail']) ?? undefined,
    phone: readFirstString(payload, ['phone', 'company_phone', 'companyPhone']) ?? undefined,
    isActive: readFirstBoolean(payload, ['is_active', 'isActive', 'active']) ?? true,
  };
}

export function parseCompanyResponse(payload: unknown): Company {
  const data = unwrapData(payload);
  const source = isRecord(data) && isRecord(data.company) ? data.company : data;
  return parseCompany(source);
}

/**
 * Request body for `POST /companies`, using only the documented field names.
 *
 * `is_active` is never sent: §4.4 reserves it for `platform_admin` updates, and
 * §4.2 does not list it as a creation field.
 */
export interface CreateCompanyRequestDto {
  name: string;
  tax_id: string;
  email?: string;
  phone?: string;
}

export function toCreateCompanyPayload(input: NewCompany): CreateCompanyRequestDto {
  const payload: CreateCompanyRequestDto = { name: input.name, tax_id: input.taxId };

  if (input.email !== undefined) payload.email = input.email;
  if (input.phone !== undefined) payload.phone = input.phone;

  return payload;
}
