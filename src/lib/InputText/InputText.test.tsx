import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import {IconEmail} from '@/internal/Icons';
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
});
