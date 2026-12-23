import type { Company, NewCompany } from '../entities/company';

/** Repository contract for company data access. */
export interface CompanyRepository {
  /**
   * Creates a company. Requires `platform_admin`; a `company_admin` receives
   * 403 (`backend-architecture.md` §4.2).
   *
   * Resolves with `null` when the backend confirmed the creation but its body
   * could not be parsed: the company response DTO is unconfirmed (§11), and a
   * 201 must not be reported to the user as a failure.
   */
  createCompany(input: NewCompany): Promise<Company | null>;
}
