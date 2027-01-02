import type {FC} from 'react';
import {useRef} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Form} from '@/lib/Form';

import type {ValidationProps} from './ValidationProps.ts';
import {ValidationState} from './ValidationProps.ts';
import {useValidation} from './useValidation.ts';
import {useExternalValidation} from './useExternalValidation.ts';
import {useRevalidateOnFormChange} from './useRevalidateOnFormChange.ts';

type TextualHarnessProps = ValidationProps & {
    hasValidators?: boolean;
    required?: boolean;
    minLength?: number;
    name?: string;
    label?: string;
    defaultValue?: string;
};

const TextualHarness: FC<TextualHarnessProps> = ({
    validation,
    hasValidators = false,
    errorMessage,
    revalidateOnFormChange,
    required,
    minLength,
    name,
    label = 'Field',
    defaultValue,
}) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const {validateTextual, validity, setValidity} = useValidation({validation, hasValidators});

    useExternalValidation({validation, setValidity, inputRef, errorMessage});
    useRevalidateOnFormChange(inputRef, validateTextual, revalidateOnFormChange);

    return (
        <div>
            <input
                ref={inputRef}
                aria-label={label}
                name={name}
                required={required}
                minLength={minLength}
                defaultValue={defaultValue}
                onInput={validateTextual}
            />
            <span data-testid={`${label}-state`}>{validity}</span>
            <button type="button" onClick={() => setValidity(ValidationState.error)}>
                Force error {label}
            </button>
        </div>
    );
};

type InteractiveHarnessProps = ValidationProps & {
    hasValidators?: boolean;
    required?: boolean;
    name?: string;
    label?: string;
};

const InteractiveHarness: FC<InteractiveHarnessProps> = ({
    validation,
    hasValidators = false,
    errorMessage,
    required,
    name,
    label = 'Accept',
}) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const {validateInteractive, validity, setValidity} = useValidation({
        validation,
        hasValidators,
    });

    useExternalValidation({validation, setValidity, inputRef, errorMessage});

    return (
        <div>
            <input
                ref={inputRef}
                type="checkbox"
                aria-label={label}
                name={name}
                required={required}
                onInput={validateInteractive}
                style={{appearance: 'auto', width: 16, height: 16}}
            />
            <span data-testid={`${label}-state`}>{validity}</span>
        </div>
    );
};

describe('useValidation & input validation hooks', () => {
    test('stays pristine when hasValidators is false and recovers from error to pristine', async () => {
        const {getByLabelText, getByTestId, getByRole} = await page.render(
            <TextualHarness hasValidators={false} />
        );

        const state = getByTestId('Field-state');
        const input = getByLabelText('Field');

        await expect.element(state).toHaveTextContent(ValidationState.pristine);

        await userEvent.type(input, 'hello');
        await expect.element(state).toHaveTextContent(ValidationState.pristine);

        await userEvent.click(getByRole('button', {name: 'Force error Field'}));
        await expect.element(state).toHaveTextContent(ValidationState.error);

        await userEvent.type(input, '!');
        await expect.element(state).toHaveTextContent(ValidationState.pristine);
    });

    test('validates native textual constraints through pristine, error, and valid states', async () => {
        const {getByLabelText, getByTestId} = await page.render(
            <TextualHarness hasValidators required minLength={4} />
        );

        const input = getByLabelText('Field');
        const state = getByTestId('Field-state');

        await expect.element(state).toHaveTextContent(ValidationState.pristine);

        await userEvent.type(input, 'ab');
        await expect.element(state).toHaveTextContent(ValidationState.error);
        expect((input.element() as HTMLInputElement).checkValidity()).toBe(false);

        await userEvent.type(input, 'cd');
        await expect.element(state).toHaveTextContent(ValidationState.valid);
        expect((input.element() as HTMLInputElement).checkValidity()).toBe(true);
    });

    test('passes textual value, ValidityState, and formState to sync ValidatorFn', async () => {
        const spy = vi.fn();
        const validator = (
            value: unknown,
            validityState: ValidityState,
            formState: Record<string, FormDataEntryValue>
        ) => {
            spy(value, validityState.valid, formState);
            return String(value) === 'bad' ? 'Custom error' : '';
        };

        const {getByLabelText, getByTestId} = await page.render(
            <Form>
                <input aria-label="Prefix" name="prefix" defaultValue="kp" />
                <TextualHarness label="Code" name="code" hasValidators validation={validator} />
            </Form>
        );

        const input = getByLabelText('Code');
        const state = getByTestId('Code-state');

        await userEvent.type(input, 'bad');
        await expect.element(state).toHaveTextContent(ValidationState.error);
        expect((input.element() as HTMLInputElement).validationMessage).toBe('Custom error');
        expect(spy).toHaveBeenLastCalledWith('bad', expect.any(Boolean), {
            prefix: 'kp',
            code: 'bad',
        });

        await userEvent.clear(input);
        await userEvent.type(input, 'good');
        await expect.element(state).toHaveTextContent(ValidationState.valid);
        expect((input.element() as HTMLInputElement).validationMessage).toBe('');
    });

    test('passes boolean checked state to sync ValidatorFn via validateInteractive', async () => {
        const spy = vi.fn();
        const validator = (
            value: unknown,
            _validityState: ValidityState,
            formState: Record<string, FormDataEntryValue>
        ) => {
            spy(value, formState);
            return value ? '' : 'Must accept terms';
        };

        const {getByLabelText, getByTestId} = await page.render(
            <Form>
                <InteractiveHarness
                    label="Terms"
                    name="terms"
                    hasValidators
                    validation={validator}
                />
            </Form>
        );

        const checkbox = getByLabelText('Terms');
        const state = getByTestId('Terms-state');

        await userEvent.click(checkbox);
        await expect.element(state).toHaveTextContent(ValidationState.valid);
        expect(spy).toHaveBeenLastCalledWith(true, {terms: 'on'});

        await userEvent.click(checkbox);
        await expect.element(state).toHaveTextContent(ValidationState.error);
        expect((checkbox.element() as HTMLInputElement).validationMessage).toBe(
            'Must accept terms'
        );
        expect(spy).toHaveBeenLastCalledWith(false, {});
    });

    test('debounces async ValidatorFn over 1000ms and sets inProgress while pending', async () => {
        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return String(value) === 'taken' ? 'Already taken' : '';
        };

        const {getByLabelText, getByTestId} = await page.render(
            <TextualHarness label="Handle" hasValidators validation={asyncValidator} />
        );

        const input = getByLabelText('Handle');
        const state = getByTestId('Handle-state');

        await userEvent.type(input, 'taken');
        await expect.element(state).toHaveTextContent(ValidationState.inProgress);

        await expect
            .poll(() => (input.element() as HTMLInputElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Already taken');
        await expect.element(state).toHaveTextContent(ValidationState.error);
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith('taken');

        await userEvent.clear(input);
        await userEvent.type(input, 'free');
        await expect.element(state).toHaveTextContent(ValidationState.inProgress);

        await expect.poll(() => state.element().textContent, {timeout: 2500}).toBe('valid');
        expect((input.element() as HTMLInputElement).validationMessage).toBe('');
    });

    test('handles rejected async ValidatorFn and reports error state', async () => {
        const rejectingStringValidator = async (_value: unknown): Promise<string> => {
            throw 'Network failure';
        };

        const {getByLabelText, getByTestId, rerender} = await page.render(
            <TextualHarness
                key="reject-string"
                label="AsyncErr"
                hasValidators
                validation={rejectingStringValidator}
            />
        );

        const stringInput = getByLabelText('AsyncErr');
        const stringState = getByTestId('AsyncErr-state');

        await userEvent.type(stringInput, 'x');
        await expect.element(stringState).toHaveTextContent(ValidationState.inProgress);

        await expect
            .poll(() => stringState.element().textContent, {timeout: 2500})
            .toBe(ValidationState.error);
        expect((stringInput.element() as HTMLInputElement).validationMessage).toBe(
            'Network failure'
        );
        expect((stringInput.element() as HTMLInputElement).checkValidity()).toBe(false);

        const rejectingErrorValidator = async (_value: unknown): Promise<string> => {
            throw new Error('Request failed');
        };
        await rerender(
            <TextualHarness
                key="reject-error"
                label="AsyncErr"
                hasValidators
                validation={rejectingErrorValidator}
            />
        );
        const errorInput = getByLabelText('AsyncErr');
        const errorState = getByTestId('AsyncErr-state');
        await userEvent.type(errorInput, 'y');
        await expect.element(errorState).toHaveTextContent(ValidationState.inProgress);

        await expect
            .poll(() => errorState.element().textContent, {timeout: 2500})
            .toBe(ValidationState.error);
        expect((errorInput.element() as HTMLInputElement).validationMessage).toBe('Request failed');

        const rejectingEmptyValidator = async (_value: unknown): Promise<string> => {
            throw '';
        };
        await rerender(
            <TextualHarness
                key="reject-empty"
                label="AsyncErr"
                hasValidators
                validation={rejectingEmptyValidator}
            />
        );
        const emptyInput = getByLabelText('AsyncErr');
        const emptyState = getByTestId('AsyncErr-state');
        await userEvent.type(emptyInput, 'z');
        await expect.element(emptyState).toHaveTextContent(ValidationState.inProgress);

        await expect
            .poll(() => emptyState.element().textContent, {timeout: 2500})
            .toBe(ValidationState.error);
        expect((emptyInput.element() as HTMLInputElement).validationMessage).toBe(
            ValidationState.error
        );
    });

    test('syncs external validation states, fallback errorMessage, and ignores onInput', async () => {
        const {getByLabelText, getByTestId, rerender} = await page.render(
            <TextualHarness label="Ext" validation={ValidationState.error} />
        );

        const input = getByLabelText('Ext');
        const inputEl = input.element() as HTMLInputElement;
        const state = getByTestId('Ext-state');

        await expect.element(state).toHaveTextContent(ValidationState.error);
        expect(inputEl.validationMessage).toBe(ValidationState.error);

        await userEvent.type(input, 'abc');
        await expect.element(state).toHaveTextContent(ValidationState.error);
        expect(inputEl.validationMessage).toBe(ValidationState.error);

        await rerender(
            <TextualHarness
                label="Ext"
                validation={ValidationState.error}
                errorMessage="Server rejected"
            />
        );
        expect(inputEl.validationMessage).toBe('Server rejected');

        await rerender(<TextualHarness label="Ext" validation={ValidationState.inProgress} />);
        await expect.element(state).toHaveTextContent(ValidationState.inProgress);
        expect(inputEl.validationMessage).toBe(ValidationState.inProgress);

        await rerender(
            <TextualHarness
                label="Ext"
                validation={ValidationState.inProgress}
                errorMessage="Checking server"
            />
        );
        expect(inputEl.validationMessage).toBe('Checking server');

        await rerender(<TextualHarness label="Ext" validation={ValidationState.valid} />);
        await expect.element(state).toHaveTextContent(ValidationState.valid);
        expect(inputEl.validationMessage).toBe('');

        await rerender(<TextualHarness label="Ext" validation={ValidationState.pristine} />);
        await expect.element(state).toHaveTextContent(ValidationState.pristine);
        expect(inputEl.validationMessage).toBe('');
    });

    test('revalidates on sibling form change only when revalidateOnFormChange is true', async () => {
        const spyWith = vi.fn();
        const spyWithout = vi.fn();

        const matchValidator = (
            value: unknown,
            _validityState: ValidityState,
            formState: Record<string, FormDataEntryValue>
        ) => {
            spyWith(value, formState.password);
            return value === formState.password ? '' : 'Passwords must match';
        };

        const staticValidator = (value: unknown) => {
            spyWithout(value);
            return '';
        };

        const {getByLabelText, getByTestId, rerender} = await page.render(
            <Form>
                <input aria-label="Password" name="password" defaultValue="secret" />
                <TextualHarness
                    label="Confirm"
                    name="confirm"
                    defaultValue="secret"
                    hasValidators
                    revalidateOnFormChange
                    validation={matchValidator}
                />
                <TextualHarness
                    label="Other"
                    name="other"
                    defaultValue="ok"
                    hasValidators
                    validation={staticValidator}
                />
            </Form>
        );

        const passwordInput = getByLabelText('Password');
        const confirmState = getByTestId('Confirm-state');

        await userEvent.type(passwordInput, '1');
        // Blur dispatches native 'change' event on text input
        await userEvent.tab();

        await expect.element(confirmState).toHaveTextContent(ValidationState.error);
        expect(spyWith).toHaveBeenCalledWith('secret', 'secret1');
        expect(spyWithout).not.toHaveBeenCalled();

        const callsBeforeUnmount = spyWith.mock.calls.length;
        await rerender(
            <Form>
                <input aria-label="Password" name="password" defaultValue="secret" />
            </Form>
        );
        await userEvent.type(getByLabelText('Password'), '2');
        await userEvent.tab();
        expect(spyWith).toHaveBeenCalledTimes(callsBeforeUnmount);
    });

    test('resets validity back to pristine and clears custom validity when parent Form resets', async () => {
        const validator = (value: unknown) => (value === 'bad' ? 'Invalid value' : '');
        const {getByLabelText, getByTestId, getByRole} = await page.render(
            <Form>
                <TextualHarness
                    label="Name"
                    name="name"
                    defaultValue="Kyiv"
                    hasValidators
                    validation={validator}
                    required
                />
                <button type="reset">Reset</button>
            </Form>
        );

        const input = getByLabelText('Name');
        const inputEl = input.element() as HTMLInputElement;
        const state = getByTestId('Name-state');

        await userEvent.clear(input);
        await userEvent.type(input, 'bad');
        await expect.element(state).toHaveTextContent(ValidationState.error);
        expect(inputEl.validationMessage).toBe('Invalid value');

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(state).toHaveTextContent(ValidationState.pristine);
        expect(inputEl.validity.customError).toBe(false);
        expect(inputEl.validationMessage).toBe('');
    });
});
