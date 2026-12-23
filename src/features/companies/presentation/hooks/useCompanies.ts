import { useMutation, useQueryClient } from '@tanstack/react-query';

import { isApiError, toUserMessage } from '@/core/api/errors';

import { companyRepository } from '../../data/repositories/company.repository.impl';
import type { NewCompany } from '../../domain/entities/company';
import {
  CompanyValidationError,
  createCompany,
  type NewCompanyField,
} from '../../domain/usecases/createCompany';

/** Server-state hooks for companies. */

export const companyKeys = {
  all: ['companies'] as const,
};

export function useCreateCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewCompany) => createCompany(companyRepository, input),
    onSuccess: () => {
      // No company list is implemented yet; invalidating the namespace keeps
      // this correct for whenever `GET /companies` is added.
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
