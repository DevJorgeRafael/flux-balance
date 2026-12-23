import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { Goal } from '@/core/models/goal';
import { SqliteGoalRepository } from '@/infrastructure/repositories';

const goalRepo = new SqliteGoalRepository();

export interface GoalOverview {
  goals: Goal[];
  isLoading: boolean;
}

export function useGoalOverview(): GoalOverview {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      goalRepo
        .getAll()
        .then((items) => {
          if (!cancelled) setGoals(items);
        })
        .catch((error) => {
          console.error('Error al cargar las metas:', error);
          if (!cancelled) setGoals([]);
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }, [])
  );

  return { goals, isLoading };
}
