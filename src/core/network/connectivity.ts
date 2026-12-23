import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

/**
 * Connectivity observation.
 *
 * Important: per `system-architecture.md` §12.7, a positive reading here is NOT
 * proof that the backend is reachable. It is only a cheap signal for *when to
 * try*. The synchronization service still has to survive DNS failures,
 * timeouts, captive portals and partial uploads on its own.
 */

export interface ConnectivityState {
  /** The device reports an active network interface. */
  readonly isConnected: boolean;
  /**
   * The platform's own reachability probe. `null` means "unknown", which is
   * common right after a network change and must not be read as "offline".
   */
  readonly isInternetReachable: boolean | null;
  readonly type: string;
}

function toConnectivityState(state: NetInfoState): ConnectivityState {
  return {
    isConnected: state.isConnected === true,
    isInternetReachable: state.isInternetReachable,
    type: state.type,
  };
}

/**
 * Whether it is worth attempting a request. Unknown reachability counts as
 * "worth trying": refusing to try would strand the queue.
 */
export function isWorthAttempting(state: ConnectivityState): boolean {
  return state.isConnected && state.isInternetReachable !== false;
}

export async function getConnectivityState(): Promise<ConnectivityState> {
  return toConnectivityState(await NetInfo.fetch());
}

export function subscribeToConnectivity(
  listener: (state: ConnectivityState) => void
): () => void {
  return NetInfo.addEventListener((state) => listener(toConnectivityState(state)));
}
