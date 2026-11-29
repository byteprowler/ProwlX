import { useCallback, useEffect, useState } from 'react';
import {
  getUnavailableP2PSnapshot,
  resolveP2PRateSnapshot,
} from '@/src/services/p2pRateProvider';
import { P2PRateSnapshot } from '@/src/types';

export function useP2PRates() {
  const [p2p, setP2p] = useState<P2PRateSnapshot>(getUnavailableP2PSnapshot);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshP2p = useCallback(async () => {
    setLoading(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const snapshot = await resolveP2PRateSnapshot(controller.signal);
      setP2p(snapshot);
    } catch {
      setP2p(getUnavailableP2PSnapshot());
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshP2p();
    const interval = window.setInterval(() => {
      void refreshP2p();
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [refreshP2p]);

  return { p2p, p2pLoading: loading, refreshP2p };
}
