import type { Company, NewCompany } from '../entities/company';
import type { CompanyRepository } from '../repositories/company.repository';

/**
 * Company creation use case.
 *
 * Validation stays minimal on purpose: `backend-architecture.md` §4.2 documents
 * no format or length rules for any field, and `security.md` §9 forbids
 * inventing them. Only presence and a permissive email shape are checked;
 * uniqueness of the tax id and the email is enforced by the backend (409).
 */

export type NewCompanyField = 'name' | 'taxId' | 'email' | 'phone';

export class CompanyValidationError extends Error {
  readonly field: NewCompanyField;

  constructor(field: NewCompanyField, message: string) {
    super(message);
    this.name = 'CompanyValidationError';
    this.field = field;
  }
}

/** Deliberately permissive: rejects obvious typos, not unusual-but-valid addresses. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function optionalText(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

export function validateNewCompany(input: NewCompany): NewCompany {
  const name = input.name.trim();

  if (name.length === 0) {
    throw new CompanyValidationError('name', 'Ingresa el nombre de la empresa.');
  }

  const taxId = input.taxId.trim();

  if (taxId.length === 0) {
    throw new CompanyValidationError('taxId', 'Ingresa el NIT o identificación tributaria.');
  }

  const email = optionalText(input.email)?.toLowerCase();

  if (email !== undefined && !EMAIL_PATTERN.test(email)) {
    throw new CompanyValidationError('email', 'El correo electrónico no es válido.');
  }

  return {
    name,
    taxId,
    email,
    phone: optionalText(input.phone),
  };
}

export async function createCompany(
  repository: CompanyRepository,
  input: NewCompany
): Promise<Company | null> {
  return repository.createCompany(validateNewCompany(input));
}
