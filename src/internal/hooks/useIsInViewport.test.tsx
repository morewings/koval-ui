import type {FC} from 'react';
import {useRef} from 'react';
import {afterEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useIsInViewport} from './useIsInViewport.tsx';

const ViewportHarness: FC<{onChange: (value: boolean) => void}> = ({onChange}) => {
    const ref = useRef<HTMLDivElement | null>(null);
    const isInViewport = useIsInViewport(ref);
    onChange(isInViewport);

    return (
        <div ref={ref} data-testid="target">
            Target
        </div>
    );
};

describe('useIsInViewport', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    test('observes ref element, updates intersection state, and disconnects on unmount', async () => {
        let observerCallback: IntersectionObserverCallback | undefined;
        const observe = vi.fn();
        const disconnect = vi.fn();

        class MockIntersectionObserver {
            constructor(callback: IntersectionObserverCallback) {
                observerCallback = callback;
            }
            observe = observe;
            disconnect = disconnect;
            unobserve = vi.fn();
            takeRecords = vi.fn(() => []);
            root = null;
            rootMargin = '';
            thresholds = [];
        }

        vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

        const states: boolean[] = [];
        const {unmount, getByTestId} = await page.render(
            <ViewportHarness onChange={value => states.push(value)} />
        );

        expect(states[0]).toBe(false);
        expect(observe).toHaveBeenCalledWith(getByTestId('target').element());

        observerCallback?.(
            [{isIntersecting: true} as IntersectionObserverEntry],
            {} as IntersectionObserver
        );
        await expect.poll(() => states.at(-1)).toBe(true);

        observerCallback?.(
            [{isIntersecting: false} as IntersectionObserverEntry],
            {} as IntersectionObserver
        );
        await expect.poll(() => states.at(-1)).toBe(false);

        await unmount();
        expect(disconnect).toHaveBeenCalledTimes(1);

        vi.unstubAllGlobals();
    });

    test('reports element in viewport using native IntersectionObserver', async () => {
        const states: boolean[] = [];
        await page.render(<ViewportHarness onChange={value => states.push(value)} />);

        await expect.poll(() => states.at(-1)).toBe(true);
    });
});
