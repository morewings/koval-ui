import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import {IconEmail} from '@/internal/Icons';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputText} from './InputText.tsx';

const ControlledInputDemo = () => {
    const [value, setValue] = useState('initial');
    return (
        <InputText
            aria-label="Controlled text"
            value={value}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        />
    );
};

describe('InputText', () => {
    libraryAPITestCase(InputText, 'InputText');

    test('updates value in controlled mode and links prefix label to input id', async () => {
        const {getByLabelText} = await page.render(<ControlledInputDemo />);
        const input = getByLabelText('Controlled text');
        await expect.element(input).toHaveValue('initial');

        await userEvent.clear(input);
        await userEvent.type(input, 'Podil');
        await expect.element(input).toHaveValue('Podil');

        const {container} = await page.render(<InputText id="email-field" prefix={IconEmail} />);
        expect(container.querySelector('label[for="email-field"]')).not.toBeNull();
    });

    test('runs synchronous and external custom validation via Constraint Validation API', async () => {
        const syncValidator = (value: unknown) =>
            String(value).length < 4 ? 'Minimum 4 characters' : '';

        const {getByLabelText, rerender} = await page.render(
            <InputText aria-label="Username" validation={syncValidator} />
        );

        const inputLocator = getByLabelText('Username');
        await userEvent.type(inputLocator, 'abc');
        const inputEl = inputLocator.element() as HTMLInputElement;
        expect(inputEl.checkValidity()).toBe(false);
        expect(inputEl.validationMessage).toBe('Minimum 4 characters');

        await userEvent.type(inputLocator, 'd');
        expect(inputEl.checkValidity()).toBe(true);

        await rerender(
            <InputText
                aria-label="Username"
                validation={ValidationState.error}
                errorMessage="Server rejected value"
            />
        );
        expect((getByLabelText('Username').element() as HTMLInputElement).validationMessage).toBe(
            'Server rejected value'
        );
    });

    test('runs debounced async validation when passed an AsyncFunction', async () => {
        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return String(value) === 'taken' ? 'Already taken' : '';
        };

        const {getByLabelText} = await page.render(
            <InputText aria-label="Handle" validation={asyncValidator} />
        );

        const inputLocator = getByLabelText('Handle');
        await userEvent.type(inputLocator, 'taken');

        await expect
            .poll(() => (inputLocator.element() as HTMLInputElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Already taken');
        expect(spy).toHaveBeenCalledWith('taken');
    });

    test('submits serialized field values inside Koval Form', async () => {
        const handleSubmit = vi.fn();
        const {getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputText aria-label="City" name="city" defaultValue="Kyiv" required />
                <Button type="submit">Send</Button>
            </Form>
        );

        await expect.element(getByLabelText('City')).toHaveValue('Kyiv');
        await userEvent.click(getByRole('button', {name: 'Send'}));

        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({city: 'Kyiv'});
    });

    test('supports uncontrolled defaultValue, placeholder, size, and type variants', async () => {
        const types = ['email', 'url', 'tel', 'search', 'password'] as const;

        const {getByLabelText, rerender} = await page.render(
            <InputText
                aria-label="Field"
                defaultValue="hello"
                placeholder="Enter text"
                size={24}
                type="email"
            />
        );

        const input = getByLabelText('Field');
        await expect.element(input).toHaveValue('hello');
        await expect.element(input).toHaveAttribute('placeholder', 'Enter text');
        await expect.element(input).toHaveAttribute('size', '24');

        for (const type of types) {
            await rerender(<InputText aria-label="Field" type={type} />);
            await expect.element(getByLabelText('Field')).toHaveAttribute('type', type);
        }
    });

    test('validates native HTML constraints including non-required email onInvalid', async () => {
        const {container, getByLabelText, rerender} = await page.render(
            <InputText aria-label="Required field" required minLength={3} maxLength={5} />
        );

        const requiredInput = getByLabelText('Required field');
        const requiredEl = requiredInput.element() as HTMLInputElement;
        await userEvent.type(requiredInput, 'ab');
        await userEvent.clear(requiredInput);
        expect(requiredEl.validity.valueMissing).toBe(true);
        expect(requiredEl.checkValidity()).toBe(false);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.type(requiredInput, 'abc');
        expect(requiredEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        expect(requiredEl.maxLength).toBe(5);
        await userEvent.type(requiredInput, 'def');
        await expect.element(requiredInput).toHaveValue('abcde');

        await rerender(<InputText aria-label="Pattern field" pattern="[A-Z]{2}" defaultValue="" />);
        const patternInput = getByLabelText('Pattern field');
        const patternEl = patternInput.element() as HTMLInputElement;
        await userEvent.type(patternInput, 'ab');
        expect(patternEl.validity.patternMismatch).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.clear(patternInput);
        await userEvent.type(patternInput, 'KY');
        expect(patternEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await rerender(
            <Form>
                <InputText aria-label="Email field" type="email" defaultValue="not-an-email" />
                <Button type="submit">Submit email</Button>
            </Form>
        );
        const emailInput = getByLabelText('Email field');
        const emailEl = emailInput.element() as HTMLInputElement;
        expect(emailEl.validity.typeMismatch).toBe(true);
        const submitBtn = container.querySelector('button[type="submit"]') as HTMLButtonElement;
        await userEvent.click(submitBtn);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.clear(emailInput);
        await userEvent.type(emailInput, 'user@example.com');
        expect(emailEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
        expect(container.querySelector(`svg.${iconClasses.valid}`)).toBeNull();
    });

    test('renders icons for each external ValidationState and respects displayIcon={false}', async () => {
        const {container, rerender} = await page.render(
            <InputText aria-label="State field" validation={ValidationState.pristine} />
        );
        expect(container.querySelector('svg')).toBeNull();

        await rerender(<InputText aria-label="State field" validation={ValidationState.valid} />);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await rerender(
            <InputText aria-label="State field" validation={ValidationState.inProgress} />
        );
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();

        await rerender(<InputText aria-label="State field" validation={ValidationState.error} />);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputText
                aria-label="State field"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector('svg')).toBeNull();
    });

    test('handles disabled state and readOnly auto-select behavior', async () => {
        const {getByLabelText, rerender} = await page.render(
            <InputText aria-label="Disabled field" disabled defaultValue="locked" />
        );
        await expect.element(getByLabelText('Disabled field')).toBeDisabled();

        await rerender(
            <InputText
                key="readonly"
                aria-label="ReadOnly field"
                readOnly
                defaultValue="Select me all"
            />
        );
        const readOnlyEl = getByLabelText('ReadOnly field').element() as HTMLInputElement;
        readOnlyEl.focus();
        readOnlyEl.setSelectionRange(0, 3);
        document.dispatchEvent(new Event('selectionchange'));
        expect(readOnlyEl.selectionStart).toBe(0);
        expect(readOnlyEl.selectionEnd).toBe('Select me all'.length);

        await rerender(
            <InputText
                key="editable"
                aria-label="Editable field"
                readOnly={false}
                defaultValue="Keep partial"
            />
        );
        const editableEl = getByLabelText('Editable field').element() as HTMLInputElement;
        editableEl.focus();
        editableEl.setSelectionRange(0, 4);
        document.dispatchEvent(new Event('selectionchange'));
        expect(editableEl.selectionStart).toBe(0);
        expect(editableEl.selectionEnd).toBe(4);
    });

    test('invokes focus, blur, keyboard, and change callbacks', async () => {
        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onKeyDown = vi.fn();
        const onKeyUp = vi.fn();
        const onChange = vi.fn();

        const {getByLabelText} = await page.render(
            <InputText
                aria-label="Events field"
                onFocus={onFocus}
                onBlur={onBlur}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
                onChange={onChange}
            />
        );

        const input = getByLabelText('Events field');
        await userEvent.click(input);
        await userEvent.type(input, 'a');
        await userEvent.tab();

        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onKeyDown).toHaveBeenCalledTimes(2);
        expect(onKeyUp).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    test('revalidates on sibling form changes and clears validation icon on Form reset', async () => {
        const matchValidator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) => (String(value) !== String(formState?.primary ?? '') ? 'Must match primary' : '');

        const {container, getByLabelText, getByRole} = await page.render(
            <Form>
                <InputText aria-label="Primary" name="primary" defaultValue="alpha" />
                <InputText
                    aria-label="Confirm"
                    name="confirm"
                    defaultValue="alpha"
                    validation={matchValidator}
                    revalidateOnFormChange
                />
                <Button type="reset">Reset</Button>
            </Form>
        );

        const primaryInput = getByLabelText('Primary');
        const confirmEl = getByLabelText('Confirm').element() as HTMLInputElement;

        await userEvent.type(primaryInput, '-changed');
        await userEvent.tab();
        await expect.poll(() => confirmEl.validationMessage).toBe('Must match primary');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(primaryInput).toHaveValue('alpha');
        await expect.poll(() => container.querySelector('svg')).toBeNull();
    });
});
