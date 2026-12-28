import {describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useCallbackRef} from './useCallbackRef.ts';

describe('useCallbackRef', () => {
    test('returns a stable callback identity across re-renders by default', async () => {
        const firstFn = vi.fn((value: number) => value + 1);
        const secondFn = vi.fn((value: number) => value * 2);

        const {result, rerender} = await page.renderHook(
            (fn: (value: number) => number = firstFn) => useCallbackRef(fn),
            {initialProps: firstFn}
        );

        const initialCallback = result.current;
        expect(initialCallback(3)).toBe(4);
        expect(firstFn).toHaveBeenCalledWith(3);

        await rerender(secondFn);

        expect(result.current).toBe(initialCallback);
        expect(result.current(3)).toBe(6);
        expect(secondFn).toHaveBeenCalledWith(3);
    });

    test('returns a new callback identity when deps change', async () => {
        const fn = vi.fn(() => 'ok');

        const {result, rerender} = await page.renderHook((dep = 'a') => useCallbackRef(fn, [dep]), {
            initialProps: 'a',
        });

        const initialCallback = result.current;

        await rerender('a');
        expect(result.current).toBe(initialCallback);

        await rerender('b');
        expect(result.current).not.toBe(initialCallback);
        expect(result.current()).toBe('ok');
    });

    test('safely no-ops when callback is undefined', async () => {
        const {result} = await page.renderHook(() => useCallbackRef<() => string>(undefined));

        expect(() => result.current()).not.toThrow();
        expect(result.current()).toBeUndefined();
    });
});
