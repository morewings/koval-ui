import type {FC} from 'react';
import {StrictMode} from 'react';
import {describe, expect, test} from 'vitest';
import {page} from 'vitest/browser';

import {useIsFirstRender} from './useIsFirstRender.tsx';

describe('useIsFirstRender', () => {
    test('returns true on the first render and false on subsequent renders', async () => {
        const {result, rerender} = await page.renderHook(() => useIsFirstRender());

        expect(result.current).toBe(true);

        await rerender();
        expect(result.current).toBe(false);

        await rerender();
        expect(result.current).toBe(false);
    });

    test('returns true on initial mount under React 18 StrictMode and false after rerender', async () => {
        const Probe: FC<{count: number}> = ({count}) => {
            const isFirst = useIsFirstRender();
            return (
                <div data-testid="value">
                    {count}:{String(isFirst)}
                </div>
            );
        };

        const {getByTestId, rerender} = await page.render(
            <StrictMode>
                <Probe count={1} />
            </StrictMode>
        );

        await expect.element(getByTestId('value')).toHaveTextContent('1:true');

        await rerender(
            <StrictMode>
                <Probe count={2} />
            </StrictMode>
        );

        await expect.element(getByTestId('value')).toHaveTextContent('2:false');
    });
});
