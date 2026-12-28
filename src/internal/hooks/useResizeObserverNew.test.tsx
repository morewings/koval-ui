import type {FC} from 'react';
import {useRef} from 'react';
import {afterEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useResizeObserver} from './useResizeObserverNew.ts';

const ResizeRectHarness: FC<{onRect: (rect?: DOMRectReadOnly) => void}> = ({onRect}) => {
    const ref = useRef<HTMLDivElement | null>(null);
    const rect = useResizeObserver(ref);
    onRect(rect);

    return (
        <div ref={ref} data-testid="box" style={{width: '120px', height: '80px'}}>
            Box
        </div>
    );
};

describe('useResizeObserver (useResizeObserverNew)', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('returns bounding rect on mount and updates on element resize', async () => {
        let latestRect: DOMRectReadOnly | undefined;
        const {getByTestId} = await page.render(
            <ResizeRectHarness
                onRect={rect => {
                    latestRect = rect;
                }}
            />
        );

        await expect.poll(() => latestRect?.width).toBe(120);
        await expect.poll(() => latestRect?.height).toBe(80);

        const box = getByTestId('box').element() as HTMLDivElement;
        box.style.width = '220px';
        box.style.height = '140px';

        await expect.poll(() => latestRect?.width).toBe(220);
        await expect.poll(() => latestRect?.height).toBe(140);
    });

    test('returns undefined when ref.current is null and disconnects on unmount', async () => {
        const observe = vi.fn();
        const disconnect = vi.fn();
        class MockResizeObserver {
            observe = observe;
            unobserve = vi.fn();
            disconnect = disconnect;
        }
        vi.stubGlobal('ResizeObserver', MockResizeObserver);

        const {result, unmount} = await page.renderHook(() => {
            const ref = useRef<HTMLElement | null>(null);
            return useResizeObserver(ref);
        });

        expect(result.current).toBeUndefined();
        expect(observe).not.toHaveBeenCalled();

        await unmount();
        expect(disconnect).toHaveBeenCalledTimes(1);

        vi.unstubAllGlobals();
    });
});
