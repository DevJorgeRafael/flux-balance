import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { SqliteCapturedTransactionRepository } from '@/infrastructure/repositories';

const pendingRepo = new SqliteCapturedTransactionRepository();

export function usePendingCount(): number {
  const [count, setCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      pendingRepo
        .countPending()
        .then((value) => {
          if (active) setCount(value);
        })
        .catch((error) => {
          console.error('Error al contar pendientes:', error);
        });
      return () => {
        active = false;
      };
    }, [])
  );

  return count;
}
