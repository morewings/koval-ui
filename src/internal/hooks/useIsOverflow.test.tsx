import type {FC} from 'react';
import {useRef} from 'react';
import {afterEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useIsOverflow} from './useIsOverflow.ts';

type HarnessProps = {
    width: number;
    height: number;
    contentWidth: number;
    contentHeight: number;
    onState: (state: {overflowX?: boolean; overflowY?: boolean}) => void;
};

const OverflowHarness: FC<HarnessProps> = ({
    width,
    height,
    contentWidth,
    contentHeight,
    onState,
}) => {
    const ref = useRef<HTMLDivElement | null>(null);
    const state = useIsOverflow(ref);
    onState(state);

    return (
        <div
            ref={ref}
            data-testid="container"
            style={{
                width: `${width}px`,
                height: `${height}px`,
                overflow: 'auto',
            }}>
            <div style={{width: `${contentWidth}px`, height: `${contentHeight}px`}} />
        </div>
    );
};

describe('useIsOverflow', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    test('detects no overflow when content fits inside container', async () => {
        let latest: {overflowX?: boolean; overflowY?: boolean} = {};
        await page.render(
            <OverflowHarness
                width={200}
                height={200}
                contentWidth={100}
                contentHeight={100}
                onState={state => {
                    latest = state;
                }}
            />
        );

        await expect.poll(() => latest).toEqual({overflowX: false, overflowY: false});
    });

    test('detects horizontal and vertical overflow when content exceeds container', async () => {
        let latest: {overflowX?: boolean; overflowY?: boolean} = {};
        await page.render(
            <OverflowHarness
                width={100}
                height={80}
                contentWidth={300}
                contentHeight={250}
                onState={state => {
                    latest = state;
                }}
            />
        );

        await expect.poll(() => latest).toEqual({overflowX: true, overflowY: true});
    });

    test('recomputes overflow after debounced window resize', async () => {
        let latest: {overflowX?: boolean; overflowY?: boolean} = {};
        const {getByTestId} = await page.render(
            <OverflowHarness
                width={200}
                height={200}
                contentWidth={150}
                contentHeight={150}
                onState={state => {
                    latest = state;
                }}
            />
        );

        await expect.poll(() => latest).toEqual({overflowX: false, overflowY: false});

        const container = getByTestId('container').element() as HTMLDivElement;
        container.style.width = '100px';
        container.style.height = '100px';
        window.dispatchEvent(new Event('resize'));

        await expect
            .poll(() => latest, {timeout: 1500})
            .toEqual({
                overflowX: true,
                overflowY: true,
            });
    });
});
