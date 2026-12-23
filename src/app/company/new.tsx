import { CompanyFormScreen } from '@/features/companies/presentation/screens/CompanyFormScreen';

/** `/company/new` — company registration, reserved to `platform_admin`. */
export default function NewCompanyRoute() {
  return <CompanyFormScreen />;
}
