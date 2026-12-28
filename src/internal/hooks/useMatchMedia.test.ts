import {afterEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useMatchMedia} from './useMatchMedia.tsx';

describe('useMatchMedia', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('matches viewport width media query and reacts to viewport changes', async () => {
        await page.viewport(1024, 768);
        const {result} = await page.renderHook(() => useMatchMedia('(width >= 768px)'));

        await expect.poll(() => result.current).toBe(true);

        await page.viewport(320, 568);
        await expect.poll(() => result.current).toBe(false);
    });

    test('updates on matchMedia change event and removes listener on unmount', async () => {
        let matches = false;
        let changeListener: (() => void) | undefined;
        const removeEventListener = vi.fn();

        vi.spyOn(window, 'matchMedia').mockImplementation(
            (query: string) =>
                ({
                    get matches() {
                        return matches;
                    },
                    media: query,
                    addEventListener: (_event: string, listener: EventListener) => {
                        changeListener = listener as () => void;
                    },
                    removeEventListener,
                }) as unknown as MediaQueryList
        );

        const {result, unmount} = await page.renderHook(() => useMatchMedia('(min-width: 800px)'));
        expect(result.current).toBe(false);

        matches = true;
        changeListener?.();
        await expect.poll(() => result.current).toBe(true);

        await unmount();
        expect(removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    });
});
