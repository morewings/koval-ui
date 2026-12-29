import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputNumber} from './InputNumber.tsx';
import numberClasses from './InputNumber.module.css';

const ControlledNumberDemo = () => {
    const [value, setValue] = useState('10');
    return (
        <InputNumber
            aria-label="Controlled number"
            value={value}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setValue((event.target as HTMLInputElement).value)
            }
        />
    );
};

describe('InputNumber', () => {
    libraryAPITestCase(InputNumber, 'InputNumber');

    test('supports controlled and uncontrolled numeric entry, attributes, disabled, and callbacks', async () => {
        const {getByLabelText} = await page.render(<ControlledNumberDemo />);
        const controlled = getByLabelText('Controlled number');
        await expect.element(controlled).toHaveValue(10);
        await userEvent.clear(controlled);
        await userEvent.type(controlled, '25');
        await expect.element(controlled).toHaveValue(25);

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onKeyDown = vi.fn();
        const onKeyUp = vi.fn();
        const onChange = vi.fn();

        const {getByLabelText: getField, rerender} = await page.render(
            <InputNumber
                aria-label="Amount"
                defaultValue={4}
                min={0}
                max={20}
                step={2}
                size={6}
                placeholder="0"
                onFocus={onFocus}
                onBlur={onBlur}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
                onChange={onChange}
            />
        );
        const amount = getField('Amount');
        await expect.element(amount).toHaveValue(4);
        await expect.element(amount).toHaveAttribute('min', '0');
        await expect.element(amount).toHaveAttribute('max', '20');
        await expect.element(amount).toHaveAttribute('step', '2');
        await expect.element(amount).toHaveAttribute('size', '6');
        await expect.element(amount).toHaveAttribute('placeholder', '0');

        await userEvent.click(amount);
        await userEvent.type(amount, '0');
        await userEvent.tab();
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onKeyDown).toHaveBeenCalledTimes(2);
        expect(onKeyUp).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledTimes(1);

        await rerender(<InputNumber key="disabled" aria-label="Disabled number" disabled />);
        await expect.element(getField('Disabled number')).toBeDisabled();
    });

    test('steps via custom spinner arrows, cleans up listener on rerender, and updates validation', async () => {
        const firstOnChange = vi.fn();
        const secondOnChange = vi.fn();

        const {container, getByLabelText, rerender} = await page.render(
            <InputNumber
                aria-label="Spinner"
                defaultValue={10}
                min={10}
                max={14}
                step={2}
                onChange={firstOnChange}
            />
        );

        const spinner = container.querySelector(`.${numberClasses.spinner}`) as HTMLElement;
        const [upArrow, downArrow] = Array.from(spinner.querySelectorAll('svg'));
        const input = getByLabelText('Spinner');

        await userEvent.click(upArrow);
        await expect.element(input).toHaveValue(12);
        expect(firstOnChange).toHaveBeenCalledTimes(1);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await rerender(
            <InputNumber
                aria-label="Spinner"
                defaultValue={10}
                min={10}
                max={14}
                step={2}
                onChange={secondOnChange}
            />
        );

        await userEvent.click(upArrow);
        await expect.element(input).toHaveValue(14);
        expect(firstOnChange).toHaveBeenCalledTimes(1);
        expect(secondOnChange).toHaveBeenCalledTimes(1);

        await userEvent.click(downArrow);
        await expect.element(input).toHaveValue(12);
        expect(secondOnChange).toHaveBeenCalledTimes(2);

        // Respects min bound
        await userEvent.click(downArrow);
        await userEvent.click(downArrow);
        await expect.element(input).toHaveValue(10);
    });

    test('validates native constraints, sync/async/external validators, and displayIcon={false}', async () => {
        const {container, getByLabelText, rerender} = await page.render(
            <InputNumber aria-label="Range" required min={5} max={10} step={2} />
        );
        const rangeInput = getByLabelText('Range');
        const rangeEl = rangeInput.element() as HTMLInputElement;

        await userEvent.type(rangeInput, '3');
        expect(rangeEl.validity.rangeUnderflow).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.clear(rangeInput);
        await userEvent.type(rangeInput, '12');
        expect(rangeEl.validity.rangeOverflow).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.clear(rangeInput);
        await userEvent.type(rangeInput, '6');
        expect(rangeEl.validity.stepMismatch).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.clear(rangeInput);
        await userEvent.type(rangeInput, '7');
        expect(rangeEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        const syncValidator = (value: unknown) => (Number(value) % 2 !== 0 ? 'Must be even' : '');
        await rerender(
            <InputNumber key="sync" aria-label="Sync number" validation={syncValidator} />
        );
        const syncInput = getByLabelText('Sync number');
        const syncEl = syncInput.element() as HTMLInputElement;
        await userEvent.type(syncInput, '3');
        expect(syncEl.validationMessage).toBe('Must be even');
        await userEvent.clear(syncInput);
        await userEvent.type(syncInput, '4');
        expect(syncEl.checkValidity()).toBe(true);

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return String(value) === '13' ? 'Unlucky number' : '';
        };
        await rerender(
            <InputNumber key="async" aria-label="Async number" validation={asyncValidator} />
        );
        const asyncInput = getByLabelText('Async number');
        await userEvent.type(asyncInput, '13');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => (asyncInput.element() as HTMLInputElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Unlucky number');
        expect(spy).toHaveBeenCalledWith('13');

        await rerender(
            <InputNumber
                key="external"
                aria-label="External number"
                validation={ValidationState.error}
                errorMessage="Invalid total"
            />
        );
        expect(
            (getByLabelText('External number').element() as HTMLInputElement).validationMessage
        ).toBe('Invalid total');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputNumber
                key="external"
                aria-label="External number"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('revalidates on sibling form changes and integrates with Form submit and reset', async () => {
        const handleSubmit = vi.fn();
        const validator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) => (Number(value) < Number(formState?.floor ?? 0) ? 'Below floor' : '');

        const {container, getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputNumber aria-label="Floor" name="floor" defaultValue={5} />
                <InputNumber
                    aria-label="Count"
                    name="count"
                    defaultValue={5}
                    validation={validator}
                    revalidateOnFormChange
                />
                <Button type="submit">Submit</Button>
                <Button type="reset">Reset</Button>
            </Form>
        );

        const floorInput = getByLabelText('Floor');
        const countEl = getByLabelText('Count').element() as HTMLInputElement;

        await userEvent.click(getByRole('button', {name: 'Submit'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({floor: '5', count: '5'});

        await userEvent.clear(floorInput);
        await userEvent.type(floorInput, '10');
        await userEvent.tab();
        await expect.poll(() => countEl.validationMessage).toBe('Below floor');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(floorInput).toHaveValue(5);
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });
});
