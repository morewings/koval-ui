import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {timeout, ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputDate} from './InputDate.tsx';
import dateClasses from './InputDate.module.css';

const ControlledDateDemo = () => {
    const [value, setValue] = useState('2026-05-10');
    return (
        <InputDate
            id="controlled-date"
            aria-label="Controlled date"
            value={value}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        />
    );
};

describe('InputDate', () => {
    libraryAPITestCase(InputDate, 'InputDate');

    test('displays placeholder and updates visible label and icon htmlFor link', async () => {
        const {container, rerender} = await page.render(
            <InputDate id="birth-date" aria-label="Birth date" />
        );
        const iconLabel = container.querySelector(`label.${dateClasses.icon}`) as HTMLLabelElement;
        const valueLabel = container.querySelector(
            `label.${dateClasses.label}`
        ) as HTMLLabelElement;
        expect(iconLabel.getAttribute('for')).toBe('birth-date');
        expect(valueLabel.textContent).toBe('YYYY-MM-DD');

        await rerender(
            <InputDate
                key="custom-placeholder"
                id="start-date"
                aria-label="Start date"
                placeholder="Pick a date"
            />
        );
        expect(
            (container.querySelector(`label.${dateClasses.label}`) as HTMLLabelElement).textContent
        ).toBe('Pick a date');

        await rerender(
            <InputDate
                key="default-val"
                id="event-date"
                aria-label="Event date"
                defaultValue="2026-08-24"
            />
        );
        expect(
            (container.querySelector(`label.${dateClasses.label}`) as HTMLLabelElement).textContent
        ).toBe('2026-08-24');
    });

    test('supports controlled updates, user-gesture click focus, callbacks, and disabled', async () => {
        const {container} = await page.render(<ControlledDateDemo />);
        const controlledEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const controlledLabel = container.querySelector(
            `label.${dateClasses.label}`
        ) as HTMLLabelElement;
        expect(controlledLabel.textContent).toBe('2026-05-10');
        await userEvent.fill(page.elementLocator(controlledEl), '2026-06-15');
        await expect.element(page.elementLocator(controlledEl)).toHaveValue('2026-06-15');
        expect(controlledLabel.textContent).toBe('2026-06-15');

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onChange = vi.fn();

        const {container: uContainer, rerender} = await page.render(
            <InputDate
                id="cb-date"
                aria-label="Callback date"
                onFocus={onFocus}
                onBlur={onBlur}
                onChange={onChange}
            />
        );
        const cbInput = uContainer.querySelector('input[type="date"]') as HTMLInputElement;
        const cbIconLabel = uContainer.querySelector(
            `label.${dateClasses.icon}`
        ) as HTMLLabelElement;
        await userEvent.click(cbIconLabel);
        await userEvent.fill(page.elementLocator(cbInput), '2026-07-01');
        cbInput.blur();
        expect(onFocus).toHaveBeenCalled();
        expect(onChange).toHaveBeenCalled();
        expect(onBlur).toHaveBeenCalled();

        await rerender(<InputDate key="disabled" aria-label="Disabled date" disabled />);
        await expect
            .element(page.elementLocator(uContainer.querySelector('input[type="date"]')!))
            .toBeDisabled();
    });

    test('validates required, min/max, sync, debounced async, and external states plus displayIcon={false}', async () => {
        const {container, rerender} = await page.render(
            <InputDate
                key="native"
                aria-label="Window date"
                required
                min="2026-01-10"
                max="2026-01-20"
            />
        );
        const nativeEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const nativeLoc = page.elementLocator(nativeEl);

        await userEvent.fill(nativeLoc, '2026-01-05');
        expect(nativeEl.validity.rangeUnderflow).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.fill(nativeLoc, '2026-01-25');
        expect(nativeEl.validity.rangeOverflow).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.fill(nativeLoc, '2026-01-15');
        expect(nativeEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.fill(nativeLoc, '');
        expect(nativeEl.validity.valueMissing).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const syncValidator = (value: unknown) =>
            value === '2026-01-01' ? 'Holiday unavailable' : '';
        await rerender(<InputDate key="sync" aria-label="Sync date" validation={syncValidator} />);
        const syncEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        await userEvent.fill(page.elementLocator(syncEl), '2026-01-01');
        expect(syncEl.validationMessage).toBe('Holiday unavailable');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return value === '2026-12-31' ? 'Date fully booked' : '';
        };
        await rerender(
            <InputDate key="async" aria-label="Async date" validation={asyncValidator} />
        );
        const asyncEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        await userEvent.fill(page.elementLocator(asyncEl), '2026-12-31');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => asyncEl.validationMessage, {timeout: 2500})
            .toBe('Date fully booked');
        expect(spy).toHaveBeenCalledWith('2026-12-31');

        await rerender(
            <InputDate
                key="external"
                aria-label="External date"
                validation={ValidationState.error}
                errorMessage="Invalid booking date"
            />
        );
        const externalEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        expect(externalEl.validationMessage).toBe('Invalid booking date');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputDate
                key="external"
                aria-label="External date"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('integrates with Form submit and reset', async () => {
        const handleSubmit = vi.fn();
        const {container, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputDate
                    aria-label="Due date"
                    name="dueDate"
                    defaultValue="2026-09-01"
                    required
                />
                <Button type="submit">Save</Button>
                <Button type="reset">Reset</Button>
            </Form>
        );
        const inputEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        await userEvent.fill(page.elementLocator(inputEl), '2026-10-01');
        await userEvent.click(getByRole('button', {name: 'Save'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({dueDate: '2026-10-01'});
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(page.elementLocator(inputEl)).toHaveValue('2026-09-01');
        expect(
            (container.querySelector(`label.${dateClasses.label}`) as HTMLLabelElement).textContent
        ).toBe('2026-09-01');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.valid}`)).toBeNull();
    });

    test('restores placeholder when cleared or reset and clears custom validity on Form reset', async () => {
        const handleSubmit = vi.fn();
        const validator = (value: unknown) => (value === '2026-01-01' ? 'Holiday unavailable' : '');

        const {container, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputDate
                    aria-label="Booking date"
                    name="bookingDate"
                    placeholder="Pick a date"
                    validation={validator}
                />
                <Button type="submit">Save</Button>
                <Button type="reset">Reset</Button>
            </Form>
        );
        const inputEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const valueLabel = container.querySelector(
            `label.${dateClasses.label}`
        ) as HTMLLabelElement;

        await userEvent.fill(page.elementLocator(inputEl), '2026-01-01');
        expect(valueLabel.textContent).toBe('2026-01-01');
        expect(inputEl.validationMessage).toBe('Holiday unavailable');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.fill(page.elementLocator(inputEl), '');
        expect(valueLabel.textContent).toBe('Pick a date');

        await userEvent.fill(page.elementLocator(inputEl), '2026-01-01');
        await userEvent.click(getByRole('button', {name: 'Reset'}));

        await expect.element(page.elementLocator(inputEl)).toHaveValue('');
        await expect.poll(() => valueLabel.textContent).toBe('Pick a date');
        expect(inputEl.validationMessage).toBe('');
        expect(inputEl.checkValidity()).toBe(true);
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).toBeNull();

        await userEvent.click(getByRole('button', {name: 'Save'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({bookingDate: ''});
    });

    test('resets label and validation icon inside a native HTML form', async () => {
        const {container, getByRole} = await page.render(
            <form>
                <InputDate
                    aria-label="Native date"
                    name="nativeDate"
                    defaultValue="2026-05-01"
                    required
                />
                <button type="reset">Reset</button>
            </form>
        );
        const inputEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const valueLabel = container.querySelector(
            `label.${dateClasses.label}`
        ) as HTMLLabelElement;

        await userEvent.fill(page.elementLocator(inputEl), '2026-06-15');
        expect(valueLabel.textContent).toBe('2026-06-15');
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(page.elementLocator(inputEl)).toHaveValue('2026-05-01');
        await expect.poll(() => valueLabel.textContent).toBe('2026-05-01');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.valid}`)).toBeNull();
    });

    test('preserves label and validation state when form reset is prevented', async () => {
        const {container, getByRole} = await page.render(
            <Form onReset={event => event.preventDefault()}>
                <InputDate
                    aria-label="Prevented date"
                    name="preventedDate"
                    defaultValue="2026-05-01"
                    required
                />
                <Button type="reset">Reset</Button>
            </Form>
        );
        const inputEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const valueLabel = container.querySelector(
            `label.${dateClasses.label}`
        ) as HTMLLabelElement;

        await userEvent.fill(page.elementLocator(inputEl), '2026-07-04');
        await userEvent.click(getByRole('button', {name: 'Reset'}));

        await expect.element(page.elementLocator(inputEl)).toHaveValue('2026-07-04');
        expect(valueLabel.textContent).toBe('2026-07-04');
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();
    });

    test('ignores stale async validation results after Form reset', async () => {
        const asyncValidator = async (value: unknown) =>
            value === '2026-12-31' ? 'Date fully booked' : '';

        const {container, getByRole} = await page.render(
            <Form>
                <InputDate
                    aria-label="Async reset date"
                    name="asyncDate"
                    defaultValue="2026-05-01"
                    validation={asyncValidator}
                />
                <Button type="reset">Reset</Button>
            </Form>
        );
        const inputEl = container.querySelector('input[type="date"]') as HTMLInputElement;

        await userEvent.fill(page.elementLocator(inputEl), '2026-12-31');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.poll(() => container.querySelector(`svg.${iconClasses.loading}`)).toBeNull();

        await timeout(1200);
        expect(inputEl.validationMessage).toBe('');
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('supports readOnly state, skips picker, allows copying date text, and submits value in Form', async () => {
        const handleSubmit = vi.fn();
        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onChange = vi.fn();

        const {container, getByRole, rerender} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputDate
                    id="ro-date"
                    aria-label="ReadOnly date"
                    name="roDate"
                    defaultValue="2026-08-24"
                    readOnly
                    onFocus={onFocus}
                    onBlur={onBlur}
                    onChange={onChange}
                />
                <Button type="submit">Save</Button>
            </Form>
        );
        const inputEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const valueLabel = container.querySelector(
            `label.${dateClasses.label}`
        ) as HTMLLabelElement;

        expect(inputEl.readOnly).toBe(true);
        expect(inputEl.disabled).toBe(false);
        expect(valueLabel.hasAttribute('for')).toBe(false);
        expect(valueLabel.textContent).toBe('2026-08-24');

        const labelStyle = getComputedStyle(valueLabel);
        expect(labelStyle.userSelect).toBe('all');
        expect(labelStyle.cursor).toBe('text');
        expect(labelStyle.borderTopColor).toBe('rgb(227, 160, 117)');

        const showPickerSpy = vi.spyOn(inputEl, 'showPicker').mockImplementation(() => {});
        inputEl.focus();
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(showPickerSpy).not.toHaveBeenCalled();

        await userEvent.keyboard('{ArrowUp}');
        expect(inputEl.value).toBe('2026-08-24');
        expect(onChange).not.toHaveBeenCalled();

        inputEl.blur();
        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(onChange).not.toHaveBeenCalled();

        await userEvent.click(valueLabel);
        expect(window.getSelection()?.toString()).toBe('2026-08-24');

        await userEvent.click(getByRole('button', {name: 'Save'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({roDate: '2026-08-24'});

        await rerender(
            <InputDate
                key="disabled-ro"
                aria-label="Disabled readOnly date"
                defaultValue="2026-08-24"
                disabled
                readOnly
            />
        );
        const disabledLabel = container.querySelector(
            `label.${dateClasses.label}`
        ) as HTMLLabelElement;
        expect(getComputedStyle(disabledLabel).cursor).toBe('not-allowed');
    });
});
