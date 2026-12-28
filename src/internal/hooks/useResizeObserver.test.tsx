import type {FC} from 'react';
import {useState} from 'react';
import {afterEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useResizeObserver} from './useResizeObserver.ts';

const ResizeHarness: FC<{onResize: (el?: HTMLDivElement | null) => void}> = ({onResize}) => {
    const [element, setElement] = useState<HTMLDivElement | null>(null);
    useResizeObserver(element, onResize);

    return (
        <div ref={setElement} data-testid="box" style={{width: '100px', height: '100px'}}>
            Box
        </div>
    );
};

describe('useResizeObserver (legacy)', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('calls onResize when the element mounts and when its dimensions change', async () => {
        const onResize = vi.fn();
        const {getByTestId} = await page.render(<ResizeHarness onResize={onResize} />);
        const box = getByTestId('box').element() as HTMLDivElement;

        await expect.poll(() => onResize.mock.calls.length).toBeGreaterThanOrEqual(1);
        expect(onResize).toHaveBeenCalledWith(box);

        const callsBeforeResize = onResize.mock.calls.length;
        box.style.width = '240px';
        await expect.poll(() => onResize.mock.calls.length).toBeGreaterThan(callsBeforeResize);
    });

    test('does not observe when element is null or undefined', async () => {
        const onResize = vi.fn();
        await page.renderHook(() => useResizeObserver(null, onResize));
        await page.renderHook(() => useResizeObserver(undefined, onResize));

        expect(onResize).not.toHaveBeenCalled();
    });

    test('disconnects observer on unmount', async () => {
        const disconnect = vi.fn();
        class MockResizeObserver {
            observe = vi.fn();
            unobserve = vi.fn();
            disconnect = disconnect;
        }
        vi.stubGlobal('ResizeObserver', MockResizeObserver);

        const onResize = vi.fn();
        const {unmount} = await page.render(<ResizeHarness onResize={onResize} />);
        await unmount();

        expect(disconnect).toHaveBeenCalled();
        vi.unstubAllGlobals();
    });
});
