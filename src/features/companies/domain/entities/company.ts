/**
 * Company domain entity.
 *
 * Fields are limited to those documented in `backend-architecture.md` §4.2 and
 * §4.4. The complete company response DTO is listed as unconfirmed in §11, so
 * everything the contract does not guarantee is optional here rather than
 * invented.
 */

export interface Company {
  readonly id: string;
  readonly name: string;
  /** Tax identifier (`tax_id`). */
  readonly taxId?: string;
  readonly email?: string;
  readonly phone?: string;
  /**
   * Activation flag. Only `platform_admin` may change it (§4.4), and it is
   * never sent on creation.
   */
  readonly isActive: boolean;
}

/**
 * Payload for `POST /api/v1/companies`.
 *
 * ASSUMPTION: §4.2 lists `name`, `tax_id`, `email` and `phone` in the request
 * body but does not say which are mandatory. `name` and `tax_id` are treated as
 * required — they are the company's identity and both are required by
 * `/auth/register` (§3.1) — while `email` and `phone` are optional. This must
 * be verified against the Go implementation.
 */
export interface NewCompany {
  readonly name: string;
  readonly taxId: string;
  readonly email?: string;
  readonly phone?: string;
}

export function describeCompanyStatus(company: Company): string {
  return company.isActive ? 'Activa' : 'Inactiva';
}

/**
 * Page size used by the company list.
 *
 * `backend-architecture.md` §4.1 documents `page` and `page_size` without
 * stating a maximum — the 100 ceiling belongs to `GET /vehicles` (§5.1) and is
 * NOT assumed here. Only the default is defined locally.
 */
export const DEFAULT_PAGE_SIZE = 20;

/** Query parameters documented for `GET /api/v1/companies` (§4.1). */
export interface CompanyQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
}

export interface CompanyPage {
  readonly items: readonly Company[];
  /**
   * Inferred, not reported: the pagination response structure is unconfirmed
   * (§11), so a full page is taken to mean "there may be more".
   */
  readonly hasMore: boolean;
  readonly page: number;
}

/**
 * Human-readable descriptor built only from confirmed optional fields, used as
 * the secondary line of a company row.
 */
export function describeCompanyContact(company: Company): string | null {
  const parts = [company.email, company.phone].filter(
    (part): part is string => typeof part === 'string' && part.length > 0
  );

  return parts.length > 0 ? parts.join(' · ') : null;
}
