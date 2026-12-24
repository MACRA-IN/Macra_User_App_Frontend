import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import kitchenService from '../services/api/kitchenService';

/**
 * Live kitchen status while the screen is focused: fetched on focus, then every `intervalMs` (default 30 s).
 * Returns the server's kitchen status ({ isOpen, closedReason, opensAt, status, ... }) or null until known.
 * Network failures keep the last known value; the server re-checks on order and payment anyway.
 */
export default function useKitchenOpenStatus(kitchenId, { intervalMs = 30000 } = {}) {
  const [status, setStatus] = useState(null);

  useFocusEffect(
    useCallback(() => {
      if (!kitchenId) {
        setStatus(null);
        return undefined;
      }
      let alive = true;
      const load = () => {
        kitchenService
          .fetchKitchenStatus(kitchenId)
          .then((res) => {
            if (alive) setStatus(res?.kitchen ?? null);
          })
          .catch(() => {});
      };
      load();
      const timer = setInterval(load, intervalMs);
      return () => {
        alive = false;
        clearInterval(timer);
      };
    }, [kitchenId, intervalMs])
  );

  return status;
}
