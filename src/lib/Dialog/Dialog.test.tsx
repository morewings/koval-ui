import type {FC, ReactNode} from 'react';
import {useEffect} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {P} from '@/lib/Text';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {Dialog} from './Dialog.tsx';
import {useDialogState} from './useDialogState.tsx';

const AutoOpenDialogWrapper: FC<{children: ReactNode}> = ({children}) => {
    const {openDialog} = useDialogState('api-dialog');
    useEffect(() => {
        openDialog();
    }, [openDialog]);
    return <>{children}</>;
};

const DialogTriggerHarness: FC<{onToggle?: (open: boolean) => void; onConfirm?: () => void}> = ({
    onToggle,
    onConfirm = () => {},
}) => {
    const {openDialog} = useDialogState('demo-dialog');
    return (
        <>
            <Button onClick={() => openDialog()}>Open modal</Button>
            <Dialog
                id="demo-dialog"
                dialogTitle="Confirm action"
                onToggle={onToggle}
                actions={[{title: 'Confirm', type: 'success', onClick: onConfirm}]}>
                <P>Dialog body content</P>
            </Dialog>
        </>
    );
};

describe('Dialog', () => {
    libraryAPITestCase(Dialog, 'Dialog', {
        defaultProps: {id: 'api-dialog'},
        wrapper: AutoOpenDialogWrapper,
        skipRef: true,
    });

    test('opens via useDialogState, executes action callbacks, and closes via Close button', async () => {
        await page.viewport(1024, 768);
        const handleToggle = vi.fn();
        const handleConfirm = vi.fn();

        const {getByRole} = await page.render(
            <DialogTriggerHarness onToggle={handleToggle} onConfirm={handleConfirm} />
        );

        await userEvent.click(getByRole('button', {name: 'Open modal'}));

        await expect.element(page.getByText('Confirm action')).toBeVisible();
        await expect.element(page.getByText('Dialog body content')).toBeVisible();
        expect(handleToggle).toHaveBeenCalledWith(true);

        await userEvent.click(page.getByRole('button', {name: 'Confirm'}));
        expect(handleConfirm).toHaveBeenCalledTimes(1);

        await userEvent.click(page.getByRole('button', {name: 'Close'}));
        expect(handleToggle).toHaveBeenCalledWith(false);
    });
});
