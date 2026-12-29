import {StrictMode, createElement} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useSyncedState} from './useSyncedState.ts';

describe('useSyncedState', () => {
    test('initializes from value, supports local updates, and resets when value changes', async () => {
        const {result, rerender, act} = await page.renderHook(
            (prop = 'initial') => useSyncedState(prop),
            {initialProps: 'initial'}
        );

        expect(result.current[0]).toBe('initial');

        await act(() => {
            result.current[1]('local');
        });
        expect(result.current[0]).toBe('local');

        await rerender('initial');
        expect(result.current[0]).toBe('local');

        await rerender('updated');
        expect(result.current[0]).toBe('updated');
    });

    test('supports a transform function for derived or cloned state', async () => {
        const initialList = [1, 2];
        const nextList = [3, 4];

        const {result, rerender, act} = await page.renderHook(
            (prop: number[] = initialList) => useSyncedState(prop, items => [...items]),
            {initialProps: initialList}
        );

        expect(result.current[0]).toEqual([1, 2]);
        expect(result.current[0]).not.toBe(initialList);

        await act(() => {
            result.current[1](prev => [...prev, 99]);
        });
        expect(result.current[0]).toEqual([1, 2, 99]);

        await rerender(nextList);
        expect(result.current[0]).toEqual([3, 4]);
        expect(result.current[0]).not.toBe(nextList);
    });

    test('handles NaN, function values, and React 18 StrictMode safely', async () => {
        const firstFn = vi.fn(() => 'first');
        const secondFn = vi.fn(() => 'second');

        const {result: fnResult, rerender: rerenderFn} = await page.renderHook(
            (prop: () => string = firstFn) => useSyncedState(prop),
            {
                initialProps: firstFn,
                wrapper: ({children}) => createElement(StrictMode, null, children),
            }
        );

        expect(fnResult.current[0]).toBe(firstFn);
        expect(firstFn).not.toHaveBeenCalled();

        await rerenderFn(secondFn);
        expect(fnResult.current[0]).toBe(secondFn);
        expect(secondFn).not.toHaveBeenCalled();

        const {result: nanResult, rerender: rerenderNaN} = await page.renderHook(
            (prop = Number.NaN) => useSyncedState(prop),
            {
                initialProps: Number.NaN,
                wrapper: ({children}) => createElement(StrictMode, null, children),
            }
        );

        expect(Number.isNaN(nanResult.current[0])).toBe(true);
        await rerenderNaN(Number.NaN);
        expect(Number.isNaN(nanResult.current[0])).toBe(true);
    });
});
