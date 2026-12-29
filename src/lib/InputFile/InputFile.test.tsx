import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputFile} from './InputFile.tsx';
import fileClasses from './InputFile.module.css';

describe('InputFile', () => {
    libraryAPITestCase(InputFile, 'InputFile');

    test('shows placeholder, uploads single/multiple files, and handles empty FileList safely', async () => {
        const onChange = vi.fn();
        const {container} = await page.render(
            <InputFile
                id="doc-upload"
                aria-label="Document"
                placeholder="Choose file"
                accept=".txt,.pdf"
                multiple
                onChange={onChange}
            />
        );
        const inputEl = container.querySelector('input[type="file"]') as HTMLInputElement;
        const inputLoc = page.elementLocator(inputEl);
        const label = container.querySelector(`label.${fileClasses.label}`) as HTMLLabelElement;

        expect(label.getAttribute('for')).toBe('doc-upload');
        expect(label.textContent).toBe('Choose file');
        expect(inputEl.getAttribute('accept')).toBe('.txt,.pdf');
        expect(inputEl.multiple).toBe(true);

        const firstFile = new File(['hello'], 'notes.txt', {type: 'text/plain'});
        const secondFile = new File(['world'], 'guide.pdf', {type: 'application/pdf'});
        await userEvent.upload(inputLoc, [firstFile, secondFile]);
        expect(label.textContent).toBe('notes.txt');
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(inputEl.files?.length).toBe(2);

        await userEvent.upload(inputLoc, []);
        expect(label.textContent).toBe('Choose file');
    });

    test('supports disabled state and focus/blur callbacks', async () => {
        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const {container, rerender} = await page.render(
            <InputFile aria-label="Upload" onFocus={onFocus} onBlur={onBlur} />
        );
        const inputEl = container.querySelector('input[type="file"]') as HTMLInputElement;
        inputEl.focus();
        inputEl.blur();
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledTimes(1);

        await rerender(<InputFile key="disabled" aria-label="Disabled upload" disabled />);
        await expect
            .element(page.elementLocator(container.querySelector('input[type="file"]')!))
            .toBeDisabled();
    });

    test('validates required, onInvalid, sync, debounced async, external states, and displayIcon={false}', async () => {
        const {container, getByRole, rerender} = await page.render(
            <Form>
                <InputFile aria-label="Avatar" placeholder="Select avatar" required />
                <Button type="submit">Upload</Button>
            </Form>
        );
        const reqEl = container.querySelector('input[type="file"]') as HTMLInputElement;
        const reqLabel = container.querySelector(`label.${fileClasses.label}`) as HTMLLabelElement;

        await userEvent.click(getByRole('button', {name: 'Upload'}));
        expect(reqEl.validity.valueMissing).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();
        expect(reqLabel.textContent).toBe('Select avatar');

        const file = new File(['img'], 'avatar.png', {type: 'image/png'});
        await userEvent.upload(page.elementLocator(reqEl), file);
        expect(reqEl.checkValidity()).toBe(true);
        expect(reqLabel.textContent).toBe('avatar.png');
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.upload(page.elementLocator(reqEl), []);
        expect(reqEl.validity.valueMissing).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const syncValidator = (value: unknown) =>
            String(value).endsWith('.exe') ? 'Executable blocked' : '';
        await rerender(<InputFile key="sync" aria-label="Sync file" validation={syncValidator} />);
        const syncEl = container.querySelector('input[type="file"]') as HTMLInputElement;
        await userEvent.upload(
            page.elementLocator(syncEl),
            new File(['bin'], 'bad.exe', {type: 'application/octet-stream'})
        );
        expect(syncEl.validationMessage).toBe('Executable blocked');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return String(value).endsWith('.zip') ? 'Archives not allowed' : '';
        };
        await rerender(
            <InputFile key="async" aria-label="Async file" validation={asyncValidator} />
        );
        const asyncEl = container.querySelector('input[type="file"]') as HTMLInputElement;
        await userEvent.upload(
            page.elementLocator(asyncEl),
            new File(['zip'], 'data.zip', {type: 'application/zip'})
        );
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => asyncEl.validationMessage, {timeout: 2500})
            .toBe('Archives not allowed');
        expect(spy).toHaveBeenCalled();

        await rerender(
            <InputFile
                key="external"
                aria-label="External file"
                validation={ValidationState.error}
                errorMessage="Upload rejected"
            />
        );
        expect(
            (container.querySelector('input[type="file"]') as HTMLInputElement).validationMessage
        ).toBe('Upload rejected');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputFile
                key="external"
                aria-label="External file"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('revalidates on sibling form change', async () => {
        const validator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) => (formState?.requireDoc === 'yes' && !value ? 'Document required' : '');

        const {container, getByLabelText} = await page.render(
            <Form>
                <input aria-label="Require doc" name="requireDoc" defaultValue="no" />
                <InputFile
                    aria-label="Proof"
                    name="proof"
                    validation={validator}
                    revalidateOnFormChange
                />
            </Form>
        );
        const flagInput = getByLabelText('Require doc');
        const proofEl = container.querySelector('input[type="file"]') as HTMLInputElement;

        await userEvent.clear(flagInput);
        await userEvent.type(flagInput, 'yes');
        await userEvent.tab();
        await expect.poll(() => proofEl.validationMessage).toBe('Document required');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();
    });
});
