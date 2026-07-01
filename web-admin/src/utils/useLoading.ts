/**
 * Unified loading state management composable.
 *
 * Usage:
 *   const { loading, withLoading } = useLoading()
 *   await withLoading(fetchData)
 *
 *   const { loading: btnLoading, withLoading: withBtnLoading } = useLoading()
 *   await withBtnLoading(submitForm)
 */

import { ref, type Ref } from "vue";

export interface UseLoadingReturn {
  loading: Ref<boolean>;
  withLoading: <T>(fn: () => Promise<T>) => Promise<T>;
}

export function useLoading(initial = false): UseLoadingReturn {
  const loading = ref(initial);

  async function withLoading<T>(fn: () => Promise<T>): Promise<T> {
    loading.value = true;
    try {
      return await fn();
    } finally {
      loading.value = false;
    }
  }

  return { loading, withLoading };
}

/**
 * Manage multiple named loading states.
 *
 * Usage:
 *   const { isLoading, start, stop, withLoading } = useMultiLoading()
 *   await withLoading('save', submitForm)
 *   isLoading('save') // true while running
 */

export interface UseMultiLoadingReturn {
  isLoading: (key: string) => boolean;
  start: (key: string) => void;
  stop: (key: string) => void;
  withLoading: <T>(key: string, fn: () => Promise<T>) => Promise<T>;
}

export function useMultiLoading(): UseMultiLoadingReturn {
  const states = ref<Record<string, boolean>>({});

  function isLoading(key: string): boolean {
    return !!states.value[key];
  }

  function start(key: string) {
    states.value[key] = true;
  }

  function stop(key: string) {
    states.value[key] = false;
  }

  async function withLoading<T>(key: string, fn: () => Promise<T>): Promise<T> {
    start(key);
    try {
      return await fn();
    } finally {
      stop(key);
    }
  }

  return { isLoading, start, stop, withLoading };
}
