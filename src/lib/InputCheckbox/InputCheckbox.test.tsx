import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputCheckbox} from './InputCheckbox.tsx';
import checkboxClasses from './InputCheckbox.module.css';

const ControlledCheckboxDemo = () => {
    const [checked, setChecked] = useState(false);
    return (
        <InputCheckbox
            label="Subscribe"
            checked={checked}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setChecked(event.target.checked)}
        />
    );
};

describe('InputCheckbox', () => {
    libraryAPITestCase(InputCheckbox, 'InputCheckbox');

    test('supports controlled and uncontrolled toggling via input and label, disabled, required, and callbacks', async () => {
        const {getByLabelText} = await page.render(<ControlledCheckboxDemo />);
        const controlled = getByLabelText('Subscribe');
        expect((controlled.element() as HTMLInputElement).checked).toBe(false);
        await userEvent.click(controlled);
        expect((controlled.element() as HTMLInputElement).checked).toBe(true);

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onChange = vi.fn();

        const {
            container,
            getByLabelText: getField,
            rerender,
        } = await page.render(
            <InputCheckbox
                id="terms-cb"
                label="Accept terms"
                defaultChecked
                required
                onFocus={onFocus}
                onBlur={onBlur}
                onChange={onChange}
            />
        );
        const label = container.querySelector('label[for="terms-cb"]') as HTMLLabelElement;
        expect(label.classList.contains(checkboxClasses.required)).toBe(true);

        const checkbox = getField('Accept terms');
        expect((checkbox.element() as HTMLInputElement).checked).toBe(true);
        await userEvent.click(label);
        expect((checkbox.element() as HTMLInputElement).checked).toBe(false);
        await userEvent.tab();
        expect(onFocus).toHaveBeenCalled();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalled();

        await rerender(<InputCheckbox key="disabled" label="Disabled box" disabled />);
        await expect.element(getField('Disabled box')).toBeDisabled();
    });

    test('syncs indeterminate DOM property and CSS class', async () => {
        const {getByLabelText, rerender} = await page.render(
            <InputCheckbox label="Select all" indeterminate />
        );
        const inputEl = getByLabelText('Select all').element() as HTMLInputElement;
        expect(inputEl.indeterminate).toBe(true);
        expect(inputEl.classList.contains(checkboxClasses.indeterminate)).toBe(true);

        await rerender(<InputCheckbox label="Select all" indeterminate={false} />);
        expect(inputEl.indeterminate).toBe(false);
        expect(inputEl.classList.contains(checkboxClasses.indeterminate)).toBe(false);
    });

    test('validates required, sync boolean checked, debounced async, and external states plus displayIcon={false}', async () => {
        const {container, getByLabelText, rerender} = await page.render(
            <InputCheckbox key="req" label="Required box" required />
        );
        const reqBox = getByLabelText('Required box');
        const reqEl = reqBox.element() as HTMLInputElement;
        await userEvent.click(reqBox);
        expect(reqEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.click(reqBox);
        expect(reqEl.validity.valueMissing).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const syncSpy = vi.fn();
        const syncValidator = (value: unknown) => {
            syncSpy(value);
            return value ? '' : 'Must confirm';
        };
        await rerender(<InputCheckbox key="sync" label="Sync box" validation={syncValidator} />);
        const syncBox = getByLabelText('Sync box');
        await userEvent.click(syncBox);
        expect(syncSpy).toHaveBeenLastCalledWith(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();
        await userEvent.click(syncBox);
        expect(syncSpy).toHaveBeenLastCalledWith(false);
        expect((syncBox.element() as HTMLInputElement).validationMessage).toBe('Must confirm');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const asyncSpy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            asyncSpy(value);
            return value ? '' : 'Async confirmation required';
        };
        await rerender(<InputCheckbox key="async" label="Async box" validation={asyncValidator} />);
        const asyncBox = getByLabelText('Async box');
        await userEvent.click(asyncBox);
        await userEvent.click(asyncBox);
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => (asyncBox.element() as HTMLInputElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Async confirmation required');
        expect(asyncSpy).toHaveBeenCalledWith(false);

        await rerender(
            <InputCheckbox
                key="external"
                label="External box"
                validation={ValidationState.error}
                errorMessage="Consent expired"
            />
        );
        expect(
            (getByLabelText('External box').element() as HTMLInputElement).validationMessage
        ).toBe('Consent expired');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputCheckbox
                key="external"
                label="External box"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector('svg')).toBeNull();
    });

    test('revalidates on sibling form change and serializes/resets inside Form', async () => {
        const handleSubmit = vi.fn();
        const validator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) => (formState?.requireAgree === 'yes' && !value ? 'Agreement needed' : '');

        const {container, getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <input aria-label="Flag" name="requireAgree" defaultValue="no" />
                <InputCheckbox
                    label="Agree"
                    name="agree"
                    value="yes"
                    validation={validator}
                    revalidateOnFormChange
                />
                <Button type="submit">Submit</Button>
                <Button type="reset">Reset</Button>
            </Form>
        );

        const agreeBox = getByLabelText('Agree');
        await userEvent.click(getByRole('button', {name: 'Submit'}));
        expect(handleSubmit).toHaveBeenLastCalledWith(expect.anything(), {requireAgree: 'no'});

        await userEvent.click(agreeBox);
        await userEvent.click(getByRole('button', {name: 'Submit'}));
        expect(handleSubmit).toHaveBeenLastCalledWith(expect.anything(), {
            requireAgree: 'no',
            agree: 'yes',
        });

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        expect((agreeBox.element() as HTMLInputElement).checked).toBe(false);

        const flagInput = getByLabelText('Flag');
        await userEvent.clear(flagInput);
        await userEvent.type(flagInput, 'yes');
        await userEvent.tab();
        await expect
            .poll(() => (agreeBox.element() as HTMLInputElement).validationMessage)
            .toBe('Agreement needed');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();
    });
});
