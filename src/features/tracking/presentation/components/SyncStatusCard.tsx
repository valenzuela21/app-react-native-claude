import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InlineBanner } from '@/components/ui/inline-banner';
import { MetricGrid, MetricTile } from '@/components/ui/metric-tile';
import { Spacing } from '@/constants/theme';
import type { PendingCounts } from '@/core/database/database.types';
import type { SyncReport } from '@/core/synchronization/sync.types';

export interface SyncStatusCardProps {
  counts: PendingCounts;
  isRunning: boolean;
  isSyncConfigured: boolean;
  lastReport: SyncReport | null;
  onSynchronize: () => void;
  onRetryFailed: () => void;
}

/** Explains why a pass ended, in terms an operator can act on. */
function describeReport(report: SyncReport): string {
  switch (report.stopReason) {
    case 'drained':
      return report.synced > 0
        ? `Última sincronización: ${report.synced} ubicaciones enviadas.`
        : 'No hay ubicaciones pendientes por enviar.';
    case 'offline':
      return 'Sin conexión: las ubicaciones se conservan en el dispositivo.';
    case 'notConfigured':
      return 'Envío no configurado: las ubicaciones se conservan en el dispositivo.';
    case 'transportFailure':
      return 'No se pudo contactar al servidor. Se reintentará automáticamente.';
    case 'unauthorized':
      return 'La sesión expiró. Inicia sesión nuevamente para sincronizar.';
    case 'batchLimitReached':
      return `Se enviaron ${report.synced} ubicaciones. Quedan más por sincronizar.`;
    case 'alreadyRunning':
      return 'Sincronización en curso…';
    case 'noSession':
      return 'Inicia sesión para sincronizar.';
  }
}

export function SyncStatusCard({
  counts,
  isRunning,
  isSyncConfigured,
  lastReport,
  onSynchronize,
  onRetryFailed,
}: SyncStatusCardProps) {
  const hasPending = counts.pending > 0 || counts.syncing > 0;
  const pendingTotal = counts.pending + counts.syncing;

  return (
    <Card>
      <ThemedText type="caption" themeColor="textSecondary">
        Sincronización
      </ThemedText>

      <MetricGrid>
        <MetricTile
          label="Pendientes"
          value={`${pendingTotal}`}
          tone={pendingTotal > 0 ? 'warning' : undefined}
        />
        <MetricTile
          label="Sincronizadas"
          value={`${counts.synced}`}
          tone={counts.synced > 0 ? 'success' : undefined}
        />
        <MetricTile
          label="Con error"
          value={`${counts.failed}`}
          tone={counts.failed > 0 ? 'danger' : undefined}
        />
      </MetricGrid>

      {!isSyncConfigured ? (
        <InlineBanner
          tone="warning"
          title="Envío de GPS no configurado"
          message="Las ubicaciones se capturan y se guardan localmente, pero no se envían hasta definir EXPO_PUBLIC_TRACKING_SYNC_PATH."
        />
      ) : null}

      {lastReport ? (
        <ThemedText type="small" themeColor="textSecondary">
          {describeReport(lastReport)}
        </ThemedText>
      ) : null}

      <View style={styles.actions}>
        <View style={styles.action}>
          <AppButton
            label="Sincronizar ahora"
            variant="secondary"
            onPress={onSynchronize}
            isLoading={isRunning}
            disabled={!isSyncConfigured || !hasPending}
          />
        </View>

        {counts.failed > 0 ? (
          <View style={styles.action}>
            <AppButton label="Reintentar fallidas" variant="secondary" onPress={onRetryFailed} />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  action: {
    flex: 1,
  },
});
