import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { SqliteCapturedTransactionRepository } from '@/infrastructure/repositories';

const pendingRepo = new SqliteCapturedTransactionRepository();

export interface PendingCountState {
  count: number;
  isLoading: boolean;
}

export function usePendingCount(): PendingCountState {
  const [state, setState] = useState<PendingCountState>({ count: 0, isLoading: true });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      pendingRepo
        .countPending()
        .then((count) => {
          if (active) setState({ count, isLoading: false });
        })
        .catch((error) => {
          console.error('Error al contar pendientes:', error);
          if (active) setState({ count: 0, isLoading: false });
        });
      return () => {
        active = false;
      };
    }, [])
  );

  return state;
}
