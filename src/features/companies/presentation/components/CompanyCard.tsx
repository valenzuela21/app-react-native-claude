import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/info-row';
import { Monogram } from '@/components/ui/monogram';
import { StatusPill } from '@/components/ui/status-pill';
import { Spacing } from '@/constants/theme';

import {
  describeCompanyContact,
  describeCompanyStatus,
  type Company,
} from '../../domain/entities/company';

/**
 * One company row.
 *
 * Only fields the contract guarantees are rendered: `id` and `name` always,
 * everything else only when the response actually carried it — the company DTO
 * is unconfirmed (`backend-architecture.md` §11).
 *
 * Rows are not pressable: `GET /companies/:companyId` (§4.3) is not wired into
 * the app yet, so there is nowhere to navigate to.
 */
export interface CompanyCardProps {
  company: Company;
  /** Marks the company the signed-in user belongs to. */
  isOwn?: boolean;
}

export function CompanyCard({ company, isOwn = false }: CompanyCardProps) {
  const contact = describeCompanyContact(company);

  return (
    <Card>
      <View style={styles.header}>
        <Monogram name={company.name} size={40} />

        <View style={styles.identity}>
          <ThemedText type="heading" numberOfLines={1}>
            {company.name}
          </ThemedText>

          {contact ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {contact}
            </ThemedText>
          ) : null}
        </View>
      </View>

      <View style={styles.pills}>
        <StatusPill
          label={describeCompanyStatus(company)}
          tone={company.isActive ? 'success' : 'textSecondary'}
        />
        {isOwn ? <StatusPill label="Tu empresa" tone="primary" /> : null}
      </View>

      {company.taxId ? <InfoRow label="NIT" value={company.taxId} isMonospaced /> : null}
      <InfoRow label="Identificador" value={company.id} isMonospaced />
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  identity: {
    flexShrink: 1,
    gap: Spacing.half,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
