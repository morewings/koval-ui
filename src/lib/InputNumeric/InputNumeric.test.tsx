import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputNumeric} from './InputNumeric.tsx';

const ControlledNumericDemo = () => {
    const [value, setValue] = useState('10');
    return (
        <InputNumeric
            aria-label="Controlled numeric"
            value={value}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setValue((event.target as HTMLInputElement).value)
            }
        />
    );
};

describe('InputNumeric', () => {
    libraryAPITestCase(InputNumeric, 'InputNumeric');

    test('renders default numeric input attributes and links prefix label', async () => {
        const {container, getByLabelText} = await page.render(
            <InputNumeric id="qty" aria-label="Quantity" placeholder="0" />
        );

        const input = getByLabelText('Quantity');
        await expect.element(input).toHaveAttribute('type', 'text');
        await expect.element(input).toHaveAttribute('inputmode', 'decimal');
        await expect.element(input).toHaveAttribute('autocomplete', 'off');
        await expect.element(input).toHaveAttribute('size', '12');
        await expect.element(input).toHaveAttribute('placeholder', '0');
        expect(container.querySelector('label[for="qty"]')).not.toBeNull();
    });

    test.each([
        {mode: 'natural' as const, valid: ['0', '42'], invalid: ['-5', '3.14', '01']},
        {mode: 'integer' as const, valid: ['-42', '+7', '0'], invalid: ['3.14']},
        {mode: 'floating' as const, valid: ['-3.14', '42', '+0.5'], invalid: ['1e5', '3.']},
        {mode: 'scientific' as const, valid: ['1.5e-3', '2E+10', '-42.5'], invalid: ['abc']},
    ])('validates pattern constraint for mode="$mode"', async ({mode, valid, invalid}) => {
        const {container, getByLabelText} = await page.render(
            <InputNumeric aria-label="Numeric mode" mode={mode} />
        );
        const input = getByLabelText('Numeric mode');
        const inputEl = input.element() as HTMLInputElement;

        for (const value of valid) {
            await userEvent.clear(input);
            await userEvent.type(input, value);
            expect(inputEl.validity.patternMismatch).toBe(false);
            expect(inputEl.checkValidity()).toBe(true);
            expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
        }

        for (const value of invalid) {
            await userEvent.clear(input);
            await userEvent.type(input, value);
            expect(inputEl.validity.patternMismatch).toBe(true);
            expect(inputEl.checkValidity()).toBe(false);
            expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();
        }
    });

    test('steps value with ArrowUp and ArrowDown using default and custom step', async () => {
        const onChange = vi.fn();
        const onKeyDown = vi.fn();
        const onKeyUp = vi.fn();

        const {container, getByLabelText, rerender} = await page.render(
            <InputNumeric
                aria-label="Stepper"
                onChange={onChange}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
            />
        );
        const input = getByLabelText('Stepper');
        await userEvent.click(input);

        await userEvent.keyboard('{ArrowUp}');
        await expect.element(input).toHaveValue('1');
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onKeyDown).toHaveBeenCalledTimes(1);
        expect(onKeyUp).toHaveBeenCalledTimes(1);

        await userEvent.clear(input);
        await userEvent.keyboard('{ArrowDown}');
        await expect.element(input).toHaveValue('-1');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputNumeric
                aria-label="Stepper"
                mode="integer"
                step={5}
                defaultValue="10"
                onChange={onChange}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
            />
        );
        await userEvent.clear(input);
        await userEvent.type(input, '10');
        onChange.mockClear();
        await userEvent.keyboard('{ArrowUp}');
        await expect.element(input).toHaveValue('15');
        expect(onChange).toHaveBeenCalledTimes(1);

        await userEvent.keyboard('{ArrowDown}');
        await expect.element(input).toHaveValue('10');
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    test('disables ArrowUp and ArrowDown stepping in scientific mode', async () => {
        const onChange = vi.fn();
        const onKeyDown = vi.fn();
        const onKeyUp = vi.fn();

        const {getByLabelText} = await page.render(
            <InputNumeric
                aria-label="Scientific"
                mode="scientific"
                defaultValue="1e5"
                onChange={onChange}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
            />
        );
        const input = getByLabelText('Scientific');
        await userEvent.click(input);
        await userEvent.keyboard('{ArrowUp}{ArrowDown}');

        await expect.element(input).toHaveValue('1e5');
        expect(onChange).not.toHaveBeenCalled();
        expect(onKeyDown).toHaveBeenCalledTimes(2);
        expect(onKeyUp).toHaveBeenCalledTimes(2);
    });

    test('supports controlled mode, size, disabled, focus/blur, validation modes, and displayIcon={false}', async () => {
        const {getByLabelText} = await page.render(<ControlledNumericDemo />);
        const controlled = getByLabelText('Controlled numeric');
        await expect.element(controlled).toHaveValue('10');
        await userEvent.clear(controlled);
        await userEvent.type(controlled, '25');
        await expect.element(controlled).toHaveValue('25');

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const {
            container,
            getByLabelText: getField,
            rerender,
        } = await page.render(
            <InputNumeric
                aria-label="Options"
                size={8}
                disabled
                onFocus={onFocus}
                onBlur={onBlur}
            />
        );
        await expect.element(getField('Options')).toHaveAttribute('size', '8');
        await expect.element(getField('Options')).toBeDisabled();

        await rerender(
            <InputNumeric aria-label="Options" required onFocus={onFocus} onBlur={onBlur} />
        );
        const optionsInput = getField('Options');
        await userEvent.click(optionsInput);
        await userEvent.type(optionsInput, '7');
        await userEvent.tab();
        expect(onFocus).toHaveBeenCalled();
        expect(onBlur).toHaveBeenCalled();
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        const syncValidator = (value: unknown) => (Number(value) < 10 ? 'Must be at least 10' : '');
        await rerender(
            <InputNumeric key="sync" aria-label="Sync numeric" validation={syncValidator} />
        );
        const syncInput = getField('Sync numeric');
        const syncEl = syncInput.element() as HTMLInputElement;
        await userEvent.type(syncInput, '4');
        expect(syncEl.validationMessage).toBe('Must be at least 10');
        await userEvent.clear(syncInput);
        await userEvent.type(syncInput, '12');
        expect(syncEl.checkValidity()).toBe(true);

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return String(value) === '99' ? 'Reserved number' : '';
        };
        await rerender(
            <InputNumeric key="async" aria-label="Async numeric" validation={asyncValidator} />
        );
        const asyncInput = getField('Async numeric');
        await userEvent.type(asyncInput, '99');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => (asyncInput.element() as HTMLInputElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Reserved number');
        expect(spy).toHaveBeenCalledWith('99');

        await rerender(
            <InputNumeric
                aria-label="External numeric"
                validation={ValidationState.error}
                errorMessage="Out of quota"
            />
        );
        expect((getField('External numeric').element() as HTMLInputElement).validationMessage).toBe(
            'Out of quota'
        );
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputNumeric
                aria-label="External numeric"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelectorAll('svg')).toHaveLength(1);
    });

    test('revalidates on sibling form changes inside Form', async () => {
        const validator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) => (Number(value) < Number(formState?.min ?? 0) ? 'Must be >= min' : '');

        const {container, getByLabelText, getByRole} = await page.render(
            <Form>
                <InputNumeric aria-label="Min" name="min" defaultValue="5" />
                <InputNumeric
                    aria-label="Value"
                    name="value"
                    defaultValue="5"
                    validation={validator}
                    revalidateOnFormChange
                />
                <Button type="reset">Reset</Button>
            </Form>
        );

        const minInput = getByLabelText('Min');
        const valueEl = getByLabelText('Value').element() as HTMLInputElement;

        await userEvent.clear(minInput);
        await userEvent.type(minInput, '10');
        await userEvent.tab();
        await expect.poll(() => valueEl.validationMessage).toBe('Must be >= min');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });
});
