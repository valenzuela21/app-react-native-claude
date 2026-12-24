import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { isApiError, toUserMessage } from '@/core/api/errors';

import { companyRepository } from '../../data/repositories/company.repository.impl';
import type { Company, CompanyQuery, NewCompany } from '../../domain/entities/company';
import {
  CompanyValidationError,
  createCompany,
  type NewCompanyField,
} from '../../domain/usecases/createCompany';
import { getCompanies } from '../../domain/usecases/getCompanies';

/** Server-state hooks for companies. */

/** Filters the list screen owns; the page is supplied by the query itself. */
export type CompanyFilters = Omit<CompanyQuery, 'page'>;

export const companyKeys = {
  all: ['companies'] as const,
  list: (filters: CompanyFilters) => ['companies', 'list', filters] as const,
};

/**
 * Paginated company list (`GET /companies`, §4.1).
 *
 * Pages are requested one at a time and appended, because the response envelope
 * does not report a total — `hasMore` is inferred from a full page, so the next
 * page is only requested while that remains true.
 */
export function useCompanyList(filters: CompanyFilters = {}) {
  return useInfiniteQuery({
    queryKey: companyKeys.list(filters),
    queryFn: ({ pageParam }) => getCompanies(companyRepository, { ...filters, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
  });
}

/**
 * Flattens the loaded pages, dropping ids already seen.
 *
 * The deduplication is defensive: if the backend ignores `page` — its
 * pagination behaviour is unconfirmed (§11) — repeated rows would otherwise
 * collide as duplicate list keys.
 */
export function flattenCompanyPages(
  pages: readonly { readonly items: readonly Company[] }[] | undefined
): Company[] {
  const seen = new Set<string>();
  const companies: Company[] = [];

  for (const page of pages ?? []) {
    for (const company of page.items) {
      if (seen.has(company.id)) continue;
      seen.add(company.id);
      companies.push(company);
    }
  }

  return companies;
}

export function useCreateCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewCompany) => createCompany(companyRepository, input),
    onSuccess: () => {
      // Invalidates every cached company query, so the list reflects the new
      // record even when the 201 body cannot be parsed.
      void queryClient.invalidateQueries({ queryKey: companyKeys.all });
    },
  });
}

export interface CompanyErrorDescription {
  message: string;
  /** Field to highlight, when the failure can be attributed to one. */
  field: NewCompanyField | null;
}

/**
 * Turns a failed creation into form feedback.
 *
 * A 409 is the documented "tax id or email already exists" conflict (§3.1,
 * §10). It cannot be narrowed to one of the two fields from the status code
 * alone, so it is attributed to the tax id and names both in the message.
 * A 403 is the documented role restriction of §4.2.
 */
export function describeCreateCompanyError(error: unknown): CompanyErrorDescription {
  if (error instanceof CompanyValidationError) {
    return { message: error.message, field: error.field };
  }

  if (isApiError(error)) {
    if (error.kind === 'conflict') {
      return {
        message: 'Ya existe una empresa con ese NIT o ese correo electrónico.',
        field: 'taxId',
      };
    }

    if (error.kind === 'forbidden') {
      return {
        message: 'Solo un administrador de plataforma puede crear empresas.',
        field: null,
      };
    }
  }

  return { message: toUserMessage(error), field: null };
}
