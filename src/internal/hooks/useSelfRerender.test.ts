import {describe, expect, test} from 'vitest';
import {page} from 'vitest/browser';

import {useSelfRerender} from './useSelfRerender.ts';

describe('useSelfRerender', () => {
    test('forces a re-render when invoked and preserves function identity', async () => {
        let renderCount = 0;

        const {result, act} = await page.renderHook(() => {
            renderCount += 1;
            return useSelfRerender();
        });

        const initialTrigger = result.current;
        expect(renderCount).toBe(1);

        await act(() => {
            result.current();
        });
        expect(renderCount).toBe(2);
        expect(result.current).toBe(initialTrigger);

        await act(() => {
            result.current();
        });
        expect(renderCount).toBe(3);
    });
});
