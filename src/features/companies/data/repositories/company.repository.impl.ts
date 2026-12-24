import {
  DEFAULT_PAGE_SIZE,
  type Company,
  type CompanyPage,
  type CompanyQuery,
  type NewCompany,
} from '../../domain/entities/company';
import type { CompanyRepository } from '../../domain/repositories/company.repository';
import { companyRemoteDataSource } from '../datasources/company.remote.datasource';
import {
  parseCompanyListResponse,
  parseCompanyResponse,
  toCompanyListParams,
  toCreateCompanyPayload,
} from '../dto/company.dto';

export const companyRepository: CompanyRepository = {
  async getCompanies(query: CompanyQuery): Promise<CompanyPage> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;

    const payload = await companyRemoteDataSource.list(
      toCompanyListParams({ ...query, page, pageSize })
    );

    const items = parseCompanyListResponse(payload);

    return {
      items,
      // Inferred rather than read from the response: the pagination envelope is
      // unconfirmed (§11), so a full page is treated as "possibly more".
      hasMore: items.length >= pageSize,
      page,
    };
  },

  async createCompany(input: NewCompany): Promise<Company | null> {
    const payload = await companyRemoteDataSource.create(toCreateCompanyPayload(input));

    try {
      return parseCompanyResponse(payload);
    } catch {
      // The 201 body is unconfirmed (§11). Reaching this point means no error
      // status was raised, so the creation is reported as done rather than
      // surfaced as a failure the user cannot act on.
      return null;
    }
  },
};
