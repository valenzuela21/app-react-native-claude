import type { Company, CompanyPage, CompanyQuery, NewCompany } from '../entities/company';

/** Repository contract for company data access. */
export interface CompanyRepository {
  /**
   * Lists companies visible to the authenticated account
   * (`backend-architecture.md` §4.1).
   *
   * Users without `platform_admin` receive only their own company, and the
   * total is 1 regardless of the filters sent.
   */
  getCompanies(query: CompanyQuery): Promise<CompanyPage>;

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
