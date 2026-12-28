import {afterEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useDocumentVisible} from './useDocumentVisible.ts';

describe('useDocumentVisible', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('returns initial document visibility state', async () => {
        const {result} = await page.renderHook(() => useDocumentVisible());
        expect(result.current).toBe(document.visibilityState === 'visible');
    });

    test('updates when visibilitychange event fires', async () => {
        let state: DocumentVisibilityState = 'visible';
        vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => state);

        const {result, act} = await page.renderHook(() => useDocumentVisible());
        expect(result.current).toBe(true);

        await act(() => {
            state = 'hidden';
            document.dispatchEvent(new Event('visibilitychange'));
        });
        expect(result.current).toBe(false);

        await act(() => {
            state = 'visible';
            document.dispatchEvent(new Event('visibilitychange'));
        });
        expect(result.current).toBe(true);
    });

    test('removes visibilitychange listener on unmount', async () => {
        const removeSpy = vi.spyOn(document, 'removeEventListener');
        const {unmount} = await page.renderHook(() => useDocumentVisible());

        await unmount();
        expect(removeSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    });
});
