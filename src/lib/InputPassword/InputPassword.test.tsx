import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputPassword} from './InputPassword.tsx';

const ControlledPasswordDemo = () => {
    const [value, setValue] = useState('secret1');
    return (
        <InputPassword
            aria-label="Controlled password"
            value={value}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        />
    );
};

describe('InputPassword', () => {
    libraryAPITestCase(InputPassword, 'InputPassword');

    test('toggles password visibility and lock icon via prefix label without losing value', async () => {
        const {container, getByLabelText} = await page.render(
            <InputPassword id="pw-toggle" aria-label="Password" defaultValue="Kyiv2026!" />
        );

        const input = getByLabelText('Password');
        const toggleLabel = container.querySelector('label[for="pw-toggle"]') as HTMLLabelElement;
        expect(toggleLabel).not.toBeNull();
        await expect.element(input).toHaveAttribute('type', 'password');
        const lockedIconMarkup = toggleLabel.innerHTML;

        await userEvent.click(toggleLabel);
        await expect.element(input).toHaveAttribute('type', 'text');
        await expect.element(input).toHaveValue('Kyiv2026!');
        expect(toggleLabel.innerHTML).not.toBe(lockedIconMarkup);

        await userEvent.click(toggleLabel);
        await expect.element(input).toHaveAttribute('type', 'password');
        await expect.element(input).toHaveValue('Kyiv2026!');
        expect(toggleLabel.innerHTML).toBe(lockedIconMarkup);
    });

    test('supports controlled and uncontrolled values, placeholder, size, disabled, and readOnly auto-select', async () => {
        const {getByLabelText, rerender} = await page.render(<ControlledPasswordDemo />);
        const controlled = getByLabelText('Controlled password');
        await expect.element(controlled).toHaveValue('secret1');
        await userEvent.clear(controlled);
        await userEvent.type(controlled, 'secret2');
        await expect.element(controlled).toHaveValue('secret2');

        await rerender(
            <InputPassword
                aria-label="Uncontrolled password"
                defaultValue="init"
                placeholder="Enter password"
                size={20}
            />
        );
        const uncontrolled = getByLabelText('Uncontrolled password');
        await expect.element(uncontrolled).toHaveValue('init');
        await expect.element(uncontrolled).toHaveAttribute('placeholder', 'Enter password');
        await expect.element(uncontrolled).toHaveAttribute('size', '20');

        await rerender(<InputPassword aria-label="Disabled password" disabled />);
        await expect.element(getByLabelText('Disabled password')).toBeDisabled();

        await rerender(
            <InputPassword
                key="readonly"
                aria-label="ReadOnly password"
                readOnly
                defaultValue="ReadOnlySecret"
            />
        );
        const readOnlyEl = getByLabelText('ReadOnly password').element() as HTMLInputElement;
        readOnlyEl.focus();
        readOnlyEl.setSelectionRange(0, 4);
        document.dispatchEvent(new Event('selectionchange'));
        expect(readOnlyEl.selectionStart).toBe(0);
        expect(readOnlyEl.selectionEnd).toBe('ReadOnlySecret'.length);
    });

    test('invokes focus, blur, keyboard, and change callbacks', async () => {
        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onKeyDown = vi.fn();
        const onKeyUp = vi.fn();
        const onChange = vi.fn();

        const {getByLabelText} = await page.render(
            <InputPassword
                aria-label="Callbacks password"
                onFocus={onFocus}
                onBlur={onBlur}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
                onChange={onChange}
            />
        );

        const input = getByLabelText('Callbacks password');
        await userEvent.click(input);
        await userEvent.type(input, 'x');
        await userEvent.tab();

        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onKeyDown).toHaveBeenCalledTimes(2);
        expect(onKeyUp).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    test('validates native constraints, sync/async/external validators, and displayIcon={false}', async () => {
        const {container, getByLabelText, rerender} = await page.render(
            <InputPassword
                aria-label="Native password"
                required
                minLength={4}
                maxLength={6}
                pattern="[a-zA-Z0-9]+"
            />
        );
        const nativeInput = getByLabelText('Native password');
        const nativeEl = nativeInput.element() as HTMLInputElement;

        await userEvent.type(nativeInput, 'ab');
        expect(nativeEl.validity.tooShort).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.clear(nativeInput);
        await userEvent.type(nativeInput, 'ab$%');
        expect(nativeEl.validity.patternMismatch).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.clear(nativeInput);
        await userEvent.type(nativeInput, 'Ab12345');
        await expect.element(nativeInput).toHaveValue('Ab1234');
        expect(nativeEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        const syncValidator = (value: unknown) =>
            String(value).includes('!') ? '' : 'Must include !';
        await rerender(
            <InputPassword key="sync" aria-label="Sync password" validation={syncValidator} />
        );
        const syncInput = getByLabelText('Sync password');
        const syncEl = syncInput.element() as HTMLInputElement;
        await userEvent.type(syncInput, 'pass');
        expect(syncEl.validationMessage).toBe('Must include !');
        await userEvent.type(syncInput, '!');
        expect(syncEl.checkValidity()).toBe(true);

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return String(value) === 'weak' ? 'Password too weak' : '';
        };
        await rerender(
            <InputPassword key="async" aria-label="Async password" validation={asyncValidator} />
        );
        const asyncInput = getByLabelText('Async password');
        await userEvent.type(asyncInput, 'weak');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => (asyncInput.element() as HTMLInputElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Password too weak');
        expect(spy).toHaveBeenCalledWith('weak');

        await rerender(
            <InputPassword
                aria-label="External password"
                validation={ValidationState.error}
                errorMessage="Compromised password"
            />
        );
        expect(
            (getByLabelText('External password').element() as HTMLInputElement).validationMessage
        ).toBe('Compromised password');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputPassword
                aria-label="External password"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelectorAll('svg')).toHaveLength(1);
    });

    test('supports cross-field confirm-password validation and clears state on Form reset', async () => {
        const confirmValidator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) => (String(value) !== String(formState?.password ?? '') ? 'Passwords do not match' : '');

        const {container, getByLabelText, getByRole} = await page.render(
            <Form>
                <InputPassword aria-label="Password" name="password" defaultValue="abc123" />
                <InputPassword
                    aria-label="Confirm password"
                    name="confirmPassword"
                    defaultValue="abc123"
                    validation={confirmValidator}
                    revalidateOnFormChange
                />
                <Button type="reset">Reset</Button>
            </Form>
        );

        const passwordInput = getByLabelText('Password', {exact: true});
        const confirmEl = getByLabelText('Confirm password').element() as HTMLInputElement;

        await userEvent.type(passwordInput, '9');
        await userEvent.tab();
        await expect.poll(() => confirmEl.validationMessage).toBe('Passwords do not match');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(passwordInput).toHaveValue('abc123');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });
});
