import type {FC} from 'react';
import {useRef} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {useDismiss} from './useDismiss.ts';

type HarnessProps = {
    isOpen: boolean;
    onDismiss: () => void;
};

const DismissHarness: FC<HarnessProps> = ({isOpen, onDismiss}) => {
    const ref = useRef<HTMLDivElement | null>(null);
    useDismiss(onDismiss, ref, isOpen);

    return (
        <div>
            <div ref={ref} data-testid="inside">
                Inside
            </div>
            <button type="button" data-testid="outside">
                Outside
            </button>
        </div>
    );
};

describe('useDismiss', () => {
    test('calls callback on Escape key when open', async () => {
        const onDismiss = vi.fn();
        await page.render(<DismissHarness isOpen={true} onDismiss={onDismiss} />);

        await userEvent.keyboard('{Escape}');
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    test('calls callback on mousedown outside ref element when open', async () => {
        const onDismiss = vi.fn();
        const {getByTestId} = await page.render(
            <DismissHarness isOpen={true} onDismiss={onDismiss} />
        );

        await userEvent.click(getByTestId('outside'));
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    test('does not call callback on mousedown inside ref element', async () => {
        const onDismiss = vi.fn();
        const {getByTestId} = await page.render(
            <DismissHarness isOpen={true} onDismiss={onDismiss} />
        );

        await userEvent.click(getByTestId('inside'));
        expect(onDismiss).not.toHaveBeenCalled();
    });

    test('does not call callback for non-Escape keys', async () => {
        const onDismiss = vi.fn();
        await page.render(<DismissHarness isOpen={true} onDismiss={onDismiss} />);

        await userEvent.keyboard('{Enter}');
        await userEvent.keyboard('a');
        expect(onDismiss).not.toHaveBeenCalled();
    });

    test('does not call callback when isOpen is false', async () => {
        const onDismiss = vi.fn();
        const {getByTestId} = await page.render(
            <DismissHarness isOpen={false} onDismiss={onDismiss} />
        );

        await userEvent.keyboard('{Escape}');
        await userEvent.click(getByTestId('outside'));
        expect(onDismiss).not.toHaveBeenCalled();
    });

    test('stops listening after unmount', async () => {
        const onDismiss = vi.fn();
        const {unmount} = await page.render(<DismissHarness isOpen={true} onDismiss={onDismiss} />);

        await unmount();
        await userEvent.keyboard('{Escape}');
        expect(onDismiss).not.toHaveBeenCalled();
    });
});
