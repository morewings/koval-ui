import {describe, expect, test} from 'vitest';
import {page} from 'vitest/browser';

import {useInternalId} from './useInternalId.ts';

describe('useInternalId', () => {
    test('returns the provided id when non-empty', async () => {
        const {result} = await page.renderHook(() => useInternalId('custom-id'));
        expect(result.current).toBe('custom-id');
    });

    test('generates a stable non-empty id when omitted', async () => {
        const {result, rerender} = await page.renderHook(() => useInternalId());
        const generatedId = result.current;

        expect(generatedId).toBeTruthy();
        expect(typeof generatedId).toBe('string');

        await rerender();
        expect(result.current).toBe(generatedId);
    });

    test('falls back to a generated id when empty string is provided', async () => {
        const {result} = await page.renderHook(() => useInternalId(''));
        expect(result.current).toBeTruthy();
        expect(result.current).not.toBe('');
    });

    test('generates distinct ids for separate hook instances', async () => {
        const first = await page.renderHook(() => useInternalId());
        const second = await page.renderHook(() => useInternalId());

        expect(first.result.current).not.toBe(second.result.current);
    });
});
