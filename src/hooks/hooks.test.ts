// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useDebounce } from './useDebounce';
import { useLocalStorage } from './useLocalStorage';

const isNumber = (value: unknown): value is number => typeof value === 'number';

describe('useDebounce', () => {
  afterEach(() => vi.useRealTimers());

  it('only updates after the value stops changing', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 250), {
      initialProps: { value: 'a' },
    });

    rerender({ value: 'ab' });
    act(() => vi.advanceTimersByTime(200));
    rerender({ value: 'abc' }); // restarts the timer
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe('a');

    act(() => vi.advanceTimersByTime(50));
    expect(result.current).toBe('abc');
  });
});

describe('useLocalStorage', () => {
  it('reads a stored value and writes updates as JSON', () => {
    localStorage.setItem('count', '5');
    const { result } = renderHook(() => useLocalStorage('count', () => 0, isNumber));
    expect(result.current[0]).toBe(5);

    act(() => result.current[1]((n) => n + 1));
    expect(localStorage.getItem('count')).toBe('6');
  });

  it.each([
    ['corrupted JSON', '{not json'],
    ['the wrong type', '"five"'],
  ])('falls back to the initial value for %s', (_, stored) => {
    localStorage.setItem('count', stored);
    const { result } = renderHook(() => useLocalStorage('count', () => 0, isNumber));
    expect(result.current[0]).toBe(0);
  });

  it('keeps working when storage throws', () => {
    const getItem = vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    const setItem = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const { result } = renderHook(() => useLocalStorage('count', () => 1, isNumber));
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
    getItem.mockRestore();
    setItem.mockRestore();
  });
});
