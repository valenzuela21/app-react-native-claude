import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { EmptyState } from '@/components/ui/empty-state';
import { InlineBanner } from '@/components/ui/inline-banner';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl, type SegmentedOption } from '@/components/ui/segmented-control';
import { SkeletonCard } from '@/components/ui/skeleton';
import { TextField } from '@/components/ui/text-field';
import { toUserMessage } from '@/core/api/errors';
import { BottomTabInset, MaxContentWidth, Spacing, WebTopBarInset } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { Vehicle, VehicleStatus } from '../../domain/entities/vehicle';
import { VehicleCard } from '../components/VehicleCard';
import { useVehicles } from '../hooks/useVehicles';

/**
 * Fleet list.
 *
 * Results are always the vehicles of the company tied to the token: no company
 * identifier is ever sent from the client (`backend-architecture.md` §7).
 *
 * Loading, error, empty and success states are all rendered explicitly, as
 * required by `coding-standards.md` §7.
 */

type StatusFilter = 'all' | VehicleStatus;

/** Values map to the documented `status` query parameter (§5.1). */
const STATUS_FILTERS: readonly SegmentedOption<StatusFilter>[] = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Activos' },
  { value: 'maintenance', label: 'Taller' },
  { value: 'inactive', label: 'Inactivos' },
];

export function VehicleListScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [plateFilter, setPlateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Both filters are sent to the backend as documented query parameters, so
  // they apply across pages instead of only to the page already loaded.
  const query = useVehicles({
    plate: plateFilter.trim() || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
  });

  const vehicles = query.data?.items ?? [];
  const hasFilter = plateFilter.trim().length > 0 || statusFilter !== 'all';

  const renderItem = ({ item }: { item: Vehicle }) => (
    <VehicleCard vehicle={item} onPress={() => router.push(`/vehicle/${item.id}`)} />
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <FlatList
          data={query.isLoading ? [] : vehicles}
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
              <ScreenHeader
                title="Flota"
                subtitle="Vehículos registrados en tu empresa."
                action={
                  <AppButton
                    label="+ Nuevo"
                    size="small"
                    onPress={() => router.push('/vehicle/new')}
                  />
                }
              />

              <View style={styles.filters}>
                <TextField
                  label="Buscar por placa"
                  isMonospaced
                  value={plateFilter}
                  onChangeText={setPlateFilter}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="ABC123"
                  returnKeyType="search"
                />

                <SegmentedControl
                  options={STATUS_FILTERS}
                  value={statusFilter}
                  onChange={setStatusFilter}
                  accessibilityLabel="Filtrar por estado"
                />
              </View>

              {query.error && vehicles.length > 0 ? (
                <InlineBanner tone="warning" message={toUserMessage(query.error)} />
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <ListPlaceholder
              isLoading={query.isLoading}
              error={query.error}
              hasFilter={hasFilter}
              onRetry={() => void query.refetch()}
              onCreate={() => router.push('/vehicle/new')}
            />
          }
          ListFooterComponent={
            query.data?.hasMore ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.footer}>
                Mostrando los primeros {vehicles.length} vehículos.
              </ThemedText>
            ) : undefined
          }
        />
      </SafeAreaView>
    </ThemedView>
  );
}

interface ListPlaceholderProps {
  isLoading: boolean;
  error: unknown;
  hasFilter: boolean;
  onRetry: () => void;
  onCreate: () => void;
}

function ListPlaceholder({
  isLoading,
  error,
  hasFilter,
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
          title="No se pudo cargar la flota"
          message={toUserMessage(error)}
          action={<AppButton label="Reintentar" variant="secondary" size="small" onPress={onRetry} />}
        />
      </View>
    );
  }

  if (hasFilter) {
    return (
      <EmptyState
        glyph="?"
        title="Sin coincidencias"
        description="Ningún vehículo coincide con los filtros aplicados."
      />
    );
  }

  return (
    <EmptyState
      glyph="+"
      title="Aún no hay vehículos"
      description="Registra el primer vehículo de tu empresa para empezar a monitorear recorridos."
      action={<AppButton label="Registrar vehículo" onPress={onCreate} />}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingTop: WebTopBarInset,
    paddingBottom: BottomTabInset + Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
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
    textAlign: 'center',
    paddingTop: Spacing.three,
  },
});
