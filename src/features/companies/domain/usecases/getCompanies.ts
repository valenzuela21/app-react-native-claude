import { DEFAULT_PAGE_SIZE, type CompanyPage, type CompanyQuery } from '../entities/company';
import type { CompanyRepository } from '../repositories/company.repository';

/**
 * Lists companies for the authenticated account.
 *
 * No company identifier is ever passed as a parameter: visibility is decided by
 * the token (`backend-architecture.md` §4.1), and sending a company id as if it
 * granted access is explicitly forbidden by §7.
 *
 * `page_size` has no documented maximum for this endpoint, so none is invented;
 * the value is only floored at 1 so an invalid page can never be requested.
 */
export async function getCompanies(
  repository: CompanyRepository,
  query: CompanyQuery = {}
): Promise<CompanyPage> {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.max(1, Math.floor(query.pageSize ?? DEFAULT_PAGE_SIZE));

  const search = query.search?.trim();

  return repository.getCompanies({
    ...query,
    page,
    pageSize,
    search: search && search.length > 0 ? search : undefined,
  });
}
