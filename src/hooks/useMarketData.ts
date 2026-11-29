import { useCallback, useEffect, useState } from 'react';
import {
  fetchPublicMarketData,
  getInitialMarketState,
} from '@/src/services/marketData';
import { MarketFeedState } from '@/src/types';

export function useMarketData() {
  const [market, setMarket] = useState<MarketFeedState>(getInitialMarketState);

  const refresh = useCallback(async (force = false) => {
    setMarket((prev) => ({
      ...prev,
      status:
        prev.status === 'ready' || prev.status === 'stale' ? prev.status : 'loading',
    }));
    const next = await fetchPublicMarketData(force);
    setMarket(next);
  }, []);

  useEffect(() => {
    void refresh(false);
    const interval = window.setInterval(() => {
      void refresh(true);
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  return { market, refresh };
}
