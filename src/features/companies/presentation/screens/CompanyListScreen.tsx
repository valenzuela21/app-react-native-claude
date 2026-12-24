import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { EmptyState } from '@/components/ui/empty-state';
import { InlineBanner } from '@/components/ui/inline-banner';
import { SegmentedControl, type SegmentedOption } from '@/components/ui/segmented-control';
import { SkeletonCard } from '@/components/ui/skeleton';
import { TextField } from '@/components/ui/text-field';
import { toUserMessage } from '@/core/api/errors';
import { useAuthStore } from '@/core/store/slices/auth.slice';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { Company } from '../../domain/entities/company';
import { CompanyCard } from '../components/CompanyCard';
import { CompanyFormModal } from '../components/CompanyFormModal';
import { flattenCompanyPages, useCompanyList } from '../hooks/useCompanies';

/**
 * Company list (`GET /api/v1/companies`, §4.1).
 *
 * No company identifier is sent: the token decides what is visible (§7). Per
 * §4.1 a user without `platform_admin` receives only their own company and the
 * total is 1 *regardless of the filters*, so for those roles the filters and
 * the creation action are not rendered at all — showing controls that the
 * backend ignores would read as a bug. This is presentation only: the backend
 * remains the authority, and a 403 from the creation is surfaced as such.
 */

type ActiveFilter = 'all' | 'active' | 'inactive';

/** Values map to the documented `is_active` query parameter. */
const ACTIVE_FILTERS: readonly SegmentedOption<ActiveFilter>[] = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Activas' },
  { value: 'inactive', label: 'Inactivas' },
];

function toIsActive(filter: ActiveFilter): boolean | undefined {
  if (filter === 'all') return undefined;
  return filter === 'active';
}

export function CompanyListScreen() {
  const theme = useTheme();

  const role = useAuthStore((state) => state.user?.role ?? 'operator');
  const ownCompanyId = useAuthStore((state) => state.user?.companyId ?? null);
  const isPlatformAdmin = role === 'platform_admin';

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const [isFormVisible, setFormVisible] = useState(false);
  const [createdName, setCreatedName] = useState<string | null>(null);

  // Filters are only sent for roles the backend actually applies them for.
  const query = useCompanyList(
    isPlatformAdmin
      ? { search: search.trim() || undefined, isActive: toIsActive(activeFilter) }
      : {}
  );

  const companies = flattenCompanyPages(query.data?.pages);
  const hasFilter = isPlatformAdmin && (search.trim().length > 0 || activeFilter !== 'all');

  const renderItem = ({ item }: { item: Company }) => (
    <CompanyCard company={item} isOwn={ownCompanyId !== null && item.id === ownCompanyId} />
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={query.isLoading ? [] : companies}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isLoading}
            onRefresh={() => void query.refetch()}
            tintColor={theme.textSecondary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.subtitle}>
                {isPlatformAdmin
                  ? 'Empresas registradas en la plataforma.'
                  : 'Datos de la empresa a la que perteneces.'}
              </ThemedText>

              {isPlatformAdmin ? (
                <AppButton
                  label="+ Nueva"
                  size="small"
                  onPress={() => {
                    setCreatedName(null);
                    setFormVisible(true);
                  }}
                />
              ) : null}
            </View>

            {isPlatformAdmin ? (
              <View style={styles.filters}>
                <TextField
                  label="Buscar"
                  value={search}
                  onChangeText={setSearch}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Nombre o NIT"
                  returnKeyType="search"
                />

                <SegmentedControl
                  options={ACTIVE_FILTERS}
                  value={activeFilter}
                  onChange={setActiveFilter}
                  accessibilityLabel="Filtrar por estado"
                />
              </View>
            ) : (
              <InlineBanner
                tone="info"
                message="Solo puedes ver la empresa a la que pertenece tu cuenta. El acceso lo define el servidor según tu sesión."
              />
            )}

            {createdName ? (
              <InlineBanner
                tone="success"
                title="Empresa creada"
                message={`${createdName} quedó registrada y activa.`}
              />
            ) : null}

            {query.error && companies.length > 0 ? (
              <InlineBanner tone="warning" message={toUserMessage(query.error)} />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <ListPlaceholder
            isLoading={query.isLoading}
            error={query.error}
            hasFilter={hasFilter}
            canCreate={isPlatformAdmin}
            onRetry={() => void query.refetch()}
            onCreate={() => {
              setCreatedName(null);
              setFormVisible(true);
            }}
          />
        }
        ListFooterComponent={
          query.hasNextPage ? (
            <View style={styles.footer}>
              <AppButton
                label="Cargar más"
                variant="secondary"
                isLoading={query.isFetchingNextPage}
                onPress={() => void query.fetchNextPage()}
              />
            </View>
          ) : undefined
        }
      />

      <CompanyFormModal
        isVisible={isFormVisible}
        onClose={() => setFormVisible(false)}
        onCreated={(company, input) => {
          // `company` is null when the 201 body could not be parsed (§11); the
          // creation still succeeded, so the submitted name is used instead.
          setCreatedName(company?.name ?? input.name.trim());
          setFormVisible(false);
          // The mutation already invalidated the company queries, so the list
          // refetches on its own.
        }}
      />
    </ThemedView>
  );
}

interface ListPlaceholderProps {
  isLoading: boolean;
  error: unknown;
  hasFilter: boolean;
  canCreate: boolean;
  onRetry: () => void;
  onCreate: () => void;
}

function ListPlaceholder({
  isLoading,
  error,
  hasFilter,
  canCreate,
  onRetry,
  onCreate,
}: ListPlaceholderProps) {
  if (isLoading) {
    return (
      <View style={styles.skeletons}>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.placeholder}>
        <InlineBanner
          tone="danger"
          title="No se pudieron cargar las empresas"
          message={toUserMessage(error)}
          action={
            <AppButton label="Reintentar" variant="secondary" size="small" onPress={onRetry} />
          }
        />
      </View>
    );
  }

  if (hasFilter) {
    return (
      <EmptyState
        glyph="?"
        title="Sin coincidencias"
        description="Ninguna empresa coincide con los filtros aplicados."
      />
    );
  }

  if (!canCreate) {
    return (
      <EmptyState
        glyph="—"
        title="Sin empresa visible"
        description="El servidor no devolvió ninguna empresa para tu cuenta."
      />
    );
  }

  return (
    <EmptyState
      glyph="+"
      title="Aún no hay empresas"
      description="Registra la primera empresa de la plataforma para empezar a operar."
      action={<AppButton label="Crear empresa" onPress={onCreate} />}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.five,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    gap: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  subtitle: {
    flexShrink: 1,
  },
  filters: {
    gap: Spacing.two,
  },
  separator: {
    height: Spacing.two,
  },
  skeletons: {
    gap: Spacing.two,
  },
  placeholder: {
    paddingVertical: Spacing.three,
  },
  footer: {
    paddingTop: Spacing.three,
  },
});
