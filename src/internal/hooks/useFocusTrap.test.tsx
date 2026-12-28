import type {FC} from 'react';
import {useState} from 'react';
import {describe, expect, test} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {useFocusTrap} from './useFocusTrap.ts';

type HarnessProps = {
    isOpen: boolean;
    condition?: boolean;
};

const FocusTrapHarness: FC<HarnessProps> = ({isOpen, condition = true}) => {
    const [container, setContainer] = useState<HTMLDivElement | null>(null);
    useFocusTrap(container, isOpen, condition);

    return (
        <div>
            <button type="button" data-testid="outside">
                Outside
            </button>
            <div ref={setContainer} data-testid="trap">
                <button type="button" data-testid="first">
                    First
                </button>
                <input type="text" data-testid="middle" aria-label="Middle input" />
                <button type="button" data-testid="last">
                    Last
                </button>
            </div>
        </div>
    );
};

describe('useFocusTrap', () => {
    test('focuses the first focusable element when opened', async () => {
        const {getByTestId} = await page.render(<FocusTrapHarness isOpen={true} />);

        await expect.element(getByTestId('first')).toHaveFocus();
    });

    test('wraps focus from last element to first on Tab', async () => {
        const {getByTestId} = await page.render(<FocusTrapHarness isOpen={true} />);
        const last = getByTestId('last');
        const first = getByTestId('first');

        await expect.element(first).toHaveFocus();
        await userEvent.tab();
        await expect.element(getByTestId('middle')).toHaveFocus();
        await userEvent.tab();
        await expect.element(last).toHaveFocus();
        await userEvent.tab();
        await expect.element(first).toHaveFocus();
    });

    test('wraps focus from first element to last on Shift+Tab', async () => {
        const {getByTestId} = await page.render(<FocusTrapHarness isOpen={true} />);

        await expect.element(getByTestId('first')).toHaveFocus();
        await userEvent.tab({shift: true});
        await expect.element(getByTestId('last')).toHaveFocus();
    });

    test('does not move or trap focus when isOpen is false', async () => {
        const {getByTestId} = await page.render(<FocusTrapHarness isOpen={false} />);
        const outside = getByTestId('outside');

        await userEvent.click(outside);
        await expect.element(outside).toHaveFocus();
    });

    test('does not move or trap focus when condition is false', async () => {
        const {getByTestId} = await page.render(
            <FocusTrapHarness isOpen={true} condition={false} />
        );
        const outside = getByTestId('outside');
        const first = getByTestId('first');

        await expect.element(first).not.toHaveFocus();
        await userEvent.click(outside);
        await expect.element(outside).toHaveFocus();
        await userEvent.tab();
        await expect.element(first).toHaveFocus();
        await userEvent.tab({shift: true});
        await expect.element(outside).toHaveFocus();
    });

    test('handles container with no focusable elements without throwing', async () => {
        const EmptyTrap: FC = () => {
            const [container, setContainer] = useState<HTMLDivElement | null>(null);
            useFocusTrap(container, true);
            return (
                <div ref={setContainer} data-testid="empty">
                    No focusable children
                </div>
            );
        };

        await page.render(<EmptyTrap />);
        await expect.element(page.getByTestId('empty')).toBeVisible();
        await userEvent.tab();
        await userEvent.tab({shift: true});
    });
});
