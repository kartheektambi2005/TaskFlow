import { useCallback, useEffect, useState } from 'react';
import { readStorage, safeJsonParse, writeStorage } from '../utils/storage';

function readValue<T>(key: string, fallback: () => T, isValid: (value: unknown) => value is T): T {
  const stored = readStorage(key);
  if (!stored.ok || stored.value === null) return fallback();
  const parsed = safeJsonParse(stored.value);
  return parsed.ok && isValid(parsed.value) ? parsed.value : fallback();
}

/**
 * `useState` that is saved to localStorage as JSON.
 * - Invalid or corrupted stored values are ignored (the `isValid` type guard decides).
 * - Storage errors never crash the app; the value just is not persisted.
 * - Changes made in another tab are picked up through the `storage` event.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: () => T,
  isValid: (value: unknown) => value is T,
): [T, (next: T | ((previous: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => readValue(key, initialValue, isValid));

  useEffect(() => {
    writeStorage(key, JSON.stringify(value));
  }, [key, value]);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== key || event.newValue === null) return;
      const parsed = safeJsonParse(event.newValue);
      if (parsed.ok && isValid(parsed.value)) setValue(parsed.value);
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [key, isValid]);

  const update = useCallback((next: T | ((previous: T) => T)) => setValue(next), []);
  return [value, update];
}
