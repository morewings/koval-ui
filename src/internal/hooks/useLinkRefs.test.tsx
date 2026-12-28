import {createRef, forwardRef, useRef} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useLinkRefs} from './useLinkRefs.ts';

const LinkedBox = forwardRef<HTMLDivElement, {onMount?: (el: HTMLDivElement | null) => void}>(
    ({onMount}, ref) => {
        const innerRef = useRef<HTMLDivElement | null>(null);
        useLinkRefs(ref, innerRef);

        return (
            <div
                ref={node => {
                    innerRef.current = node;
                    onMount?.(node);
                }}
                data-testid="linked">
                Linked
            </div>
        );
    }
);

LinkedBox.displayName = 'LinkedBox';

describe('useLinkRefs', () => {
    test('links forwarded object ref to innerRef', async () => {
        const outerRef = createRef<HTMLDivElement>();
        const {getByTestId} = await page.render(<LinkedBox ref={outerRef} />);

        expect(outerRef.current).toBe(getByTestId('linked').element());
    });

    test('links forwarded callback ref to innerRef', async () => {
        const callbackRef = vi.fn();
        const {getByTestId} = await page.render(<LinkedBox ref={callbackRef} />);

        expect(callbackRef).toHaveBeenCalledWith(getByTestId('linked').element());
    });

    test('works without an outer ref', async () => {
        let capturedInner: HTMLDivElement | null = null;
        const {getByTestId} = await page.render(
            <LinkedBox
                onMount={node => {
                    capturedInner = node;
                }}
            />
        );

        expect(capturedInner).toBe(getByTestId('linked').element());
    });
});
