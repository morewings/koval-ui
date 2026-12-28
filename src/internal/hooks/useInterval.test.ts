import {afterEach, beforeEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useInterval} from './useInterval.ts';

describe('useInterval', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('calls callback repeatedly at the specified interval', async () => {
        const callback = vi.fn();
        const {unmount} = await page.renderHook(() => useInterval({callback, interval: 100}));

        vi.advanceTimersByTime(350);
        expect(callback).toHaveBeenCalledTimes(3);

        await unmount();
        vi.advanceTimersByTime(300);
        expect(callback).toHaveBeenCalledTimes(3);
    });

    test('does not start interval when interval is null', async () => {
        const callback = vi.fn();
        await page.renderHook(() => useInterval({callback, interval: null}));

        vi.advanceTimersByTime(500);
        expect(callback).not.toHaveBeenCalled();
    });

    test('pauses and resumes when condition toggles', async () => {
        const callback = vi.fn();
        const {rerender} = await page.renderHook(
            (condition = false) => useInterval({callback, interval: 100, condition}),
            {initialProps: false}
        );

        vi.advanceTimersByTime(300);
        expect(callback).not.toHaveBeenCalled();

        await rerender(true);
        vi.advanceTimersByTime(250);
        expect(callback).toHaveBeenCalledTimes(2);

        await rerender(false);
        vi.advanceTimersByTime(300);
        expect(callback).toHaveBeenCalledTimes(2);
    });

    test('uses the latest callback without resetting the timer', async () => {
        const firstCallback = vi.fn();
        const secondCallback = vi.fn();

        const {rerender} = await page.renderHook(
            (cb: () => void = firstCallback) => useInterval({callback: cb, interval: 100}),
            {initialProps: firstCallback}
        );

        vi.advanceTimersByTime(50);
        await rerender(secondCallback);
        vi.advanceTimersByTime(50);

        expect(firstCallback).not.toHaveBeenCalled();
        expect(secondCallback).toHaveBeenCalledTimes(1);
    });
});
