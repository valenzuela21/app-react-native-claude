import type { Company, NewCompany } from '../../domain/entities/company';
import type { CompanyRepository } from '../../domain/repositories/company.repository';
import { companyRemoteDataSource } from '../datasources/company.remote.datasource';
import { parseCompanyResponse, toCreateCompanyPayload } from '../dto/company.dto';

export const companyRepository: CompanyRepository = {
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
