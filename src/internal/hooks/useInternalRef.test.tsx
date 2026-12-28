import {createRef, forwardRef} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useInternalRef} from './useInternalRef.ts';

const TestBox = forwardRef<HTMLDivElement, {onMount?: (el: HTMLDivElement | null) => void}>(
    ({onMount}, ref) => {
        const innerRef = useInternalRef(ref);
        return (
            <div
                ref={node => {
                    innerRef.current = node;
                    onMount?.(node);
                }}
                data-testid="box">
                Box
            </div>
        );
    }
);

TestBox.displayName = 'TestBox';

describe('useInternalRef', () => {
    test('populates forwarded object ref with inner DOM node', async () => {
        const outerRef = createRef<HTMLDivElement>();
        const {getByTestId} = await page.render(<TestBox ref={outerRef} />);

        const element = getByTestId('box').element();
        expect(outerRef.current).toBe(element);
    });

    test('invokes forwarded callback ref with inner DOM node', async () => {
        const callbackRef = vi.fn();
        const {getByTestId} = await page.render(<TestBox ref={callbackRef} />);

        const element = getByTestId('box').element();
        expect(callbackRef).toHaveBeenCalledWith(element);
    });

    test('returns a usable internal ref when no outer ref is provided', async () => {
        let capturedInner: HTMLDivElement | null = null;
        const {getByTestId} = await page.render(
            <TestBox
                onMount={node => {
                    capturedInner = node;
                }}
            />
        );

        expect(capturedInner).toBe(getByTestId('box').element());
    });
});
