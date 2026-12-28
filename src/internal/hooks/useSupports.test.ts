import {describe, expect, test} from 'vitest';
import {page} from 'vitest/browser';

import {useSupports} from './useSupports.ts';

describe('useSupports', () => {
    test('returns true for supported CSS conditions', async () => {
        const {result} = await page.renderHook(() => useSupports('display: grid'));
        expect(result.current).toBe(true);
    });

    test('returns false for unsupported CSS conditions', async () => {
        const {result} = await page.renderHook(() => useSupports('not-a-real-prop: 123px'));
        expect(result.current).toBe(false);
    });

    test('re-evaluates when supportCondition changes', async () => {
        const {result, rerender} = await page.renderHook(
            (condition = 'display: flex') => useSupports(condition),
            {initialProps: 'display: flex'}
        );

        expect(result.current).toBe(true);

        await rerender('definitely-invalid: value');
        expect(result.current).toBe(false);
    });
});
