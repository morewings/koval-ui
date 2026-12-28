import {describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {runIfFn, useControllableState} from './useControllableState.ts';

describe('runIfFn', () => {
    test('returns primitive or object values unchanged', () => {
        const obj = {key: 'value'};
        expect(runIfFn(42)).toBe(42);
        expect(runIfFn('hello')).toBe('hello');
        expect(runIfFn(obj)).toBe(obj);
    });

    test('invokes functions with provided arguments', () => {
        const fn = vi.fn((a: number, b: number) => a + b);
        expect(runIfFn(fn, 2, 3)).toBe(5);
        expect(fn).toHaveBeenCalledWith(2, 3);
    });
});

describe('useControllableState', () => {
    test('supports uncontrolled mode with defaultValue and updater functions', async () => {
        const onChange = vi.fn();
        const {result, act} = await page.renderHook(() =>
            useControllableState({defaultValue: 1, onChange})
        );

        expect(result.current[0]).toBe(1);

        await act(() => {
            result.current[1](5);
        });
        expect(result.current[0]).toBe(5);
        expect(onChange).toHaveBeenCalledWith(5);

        await act(() => {
            result.current[1](prev => prev + 2);
        });
        expect(result.current[0]).toBe(7);
        expect(onChange).toHaveBeenCalledWith(7);
    });

    test('supports lazy initializer function for defaultValue', async () => {
        const initializer = vi.fn(() => 'initial');
        const {result} = await page.renderHook(() =>
            useControllableState({defaultValue: initializer})
        );

        expect(result.current[0]).toBe('initial');
        expect(initializer).toHaveBeenCalledTimes(1);
    });

    test('supports controlled mode without mutating internal value', async () => {
        const onChange = vi.fn();
        const {result, rerender, act} = await page.renderHook(
            (value = 'a') => useControllableState({value, onChange}),
            {initialProps: 'a'}
        );

        expect(result.current[0]).toBe('a');

        await act(() => {
            result.current[1]('b');
        });
        expect(result.current[0]).toBe('a');
        expect(onChange).toHaveBeenCalledWith('b');

        await rerender('b');
        expect(result.current[0]).toBe('b');
    });

    test('respects shouldUpdate predicate and skips unchanged values by default', async () => {
        const onChange = vi.fn();
        const shouldUpdate = vi.fn((prev: number, next: number) => next > prev);
        const {result, act} = await page.renderHook(() =>
            useControllableState({defaultValue: 5, onChange, shouldUpdate})
        );

        await act(() => {
            result.current[1](3);
        });
        expect(shouldUpdate).toHaveBeenCalledWith(5, 3);
        expect(result.current[0]).toBe(5);
        expect(onChange).not.toHaveBeenCalled();

        await act(() => {
            result.current[1](8);
        });
        expect(result.current[0]).toBe(8);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(8);
    });

    test('uses the latest onChange callback without resetting state', async () => {
        const firstOnChange = vi.fn();
        const secondOnChange = vi.fn();

        const {result, rerender, act} = await page.renderHook(
            (onChange: (value: number) => void = firstOnChange) =>
                useControllableState({defaultValue: 0, onChange}),
            {initialProps: firstOnChange}
        );

        await rerender(secondOnChange);
        await act(() => {
            result.current[1](1);
        });

        expect(firstOnChange).not.toHaveBeenCalled();
        expect(secondOnChange).toHaveBeenCalledWith(1);
    });

    test('does not fire onChange when next value equals current value by default', async () => {
        const onChange = vi.fn();
        const {result, act} = await page.renderHook(() =>
            useControllableState({defaultValue: 'same', onChange})
        );

        await act(() => {
            result.current[1]('same');
        });

        expect(onChange).not.toHaveBeenCalled();
    });
});
