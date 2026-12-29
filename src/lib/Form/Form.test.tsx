import type {FC} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {InputText} from '@/lib/InputText';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {Form} from './Form.tsx';
import {useFormActions, useFormSelectors} from './useFormContext.ts';

const FormStateProbe: FC = () => {
    const {pristine} = useFormSelectors();
    const {markAsDirty, markAsPristine} = useFormActions();

    return (
        <div>
            <span data-testid="form-pristine">{String(pristine)}</span>
            <button type="button" onClick={markAsDirty}>
                Mark dirty
            </button>
            <button type="button" onClick={markAsPristine}>
                Mark pristine
            </button>
        </div>
    );
};

describe('Form', () => {
    libraryAPITestCase(Form, 'Form', {
        defaultProps: {children: 'Form body'},
    });

    test('prevents default submit and passes serialized formState to onSubmit', async () => {
        const handleSubmit = vi.fn();
        const {getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputText aria-label="City" name="city" defaultValue="Kyiv" />
                <InputText aria-label="Country" name="country" defaultValue="Ukraine" />
                <Button type="submit">Submit</Button>
            </Form>
        );

        await userEvent.clear(getByLabelText('City'));
        await userEvent.type(getByLabelText('City'), 'Lviv');
        await userEvent.click(getByRole('button', {name: 'Submit'}));

        expect(handleSubmit).toHaveBeenCalledTimes(1);
        const [event, formState] = handleSubmit.mock.calls[0];
        expect(event.defaultPrevented).toBe(true);
        expect(formState).toEqual({city: 'Lviv', country: 'Ukraine'});
    });

    test('marks form dirty on change and passes formState to onChange', async () => {
        const handleChange = vi.fn();
        const {getByLabelText, getByTestId} = await page.render(
            <Form onChange={handleChange}>
                <FormStateProbe />
                <InputText aria-label="Title" name="title" defaultValue="" />
            </Form>
        );

        await expect.element(getByTestId('form-pristine')).toHaveTextContent('true');

        await userEvent.type(getByLabelText('Title'), 'Hello');
        await expect.element(getByTestId('form-pristine')).toHaveTextContent('false');
        expect(handleChange).toHaveBeenCalled();
        expect(handleChange.mock.calls[handleChange.mock.calls.length - 1][1]).toEqual({
            title: 'Hello',
        });
    });

    test('calls onInvalid and marks form dirty when submitting invalid required field', async () => {
        const handleInvalid = vi.fn();
        const handleSubmit = vi.fn();
        const {getByRole, getByTestId} = await page.render(
            <Form onInvalid={handleInvalid} onSubmit={handleSubmit}>
                <FormStateProbe />
                <InputText aria-label="Email" name="email" required />
                <Button type="submit">Submit</Button>
            </Form>
        );

        await expect.element(getByTestId('form-pristine')).toHaveTextContent('true');
        await userEvent.click(getByRole('button', {name: 'Submit'}));

        expect(handleInvalid).toHaveBeenCalledTimes(1);
        expect(handleInvalid.mock.calls[0][1]).toEqual({email: ''});
        expect(handleSubmit).not.toHaveBeenCalled();
        await expect.element(getByTestId('form-pristine')).toHaveTextContent('false');
    });

    test('bypasses native validation blocking when noValidate is set', async () => {
        const handleSubmit = vi.fn();
        const {getByRole} = await page.render(
            <Form noValidate onSubmit={handleSubmit}>
                <InputText aria-label="Email" name="email" type="email" required />
                <Button type="submit">Submit</Button>
            </Form>
        );

        await userEvent.click(getByRole('button', {name: 'Submit'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({email: ''});
    });

    test('resets values, restores pristine state, and clears child validation icons on reset', async () => {
        const handleReset = vi.fn();
        const {container, getByLabelText, getByRole, getByTestId} = await page.render(
            <Form onReset={handleReset}>
                <FormStateProbe />
                <InputText aria-label="Username" name="username" defaultValue="dima" required />
                <Button type="reset">Reset</Button>
            </Form>
        );

        const input = getByLabelText('Username');
        await userEvent.clear(input);
        await userEvent.type(input, 'olena');
        await expect.element(getByTestId('form-pristine')).toHaveTextContent('false');
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));

        expect(handleReset).toHaveBeenCalledTimes(1);
        await expect.element(input).toHaveValue('dima');
        await expect.element(getByTestId('form-pristine')).toHaveTextContent('true');
        expect(container.querySelector(`svg.${iconClasses.valid}`)).toBeNull();
    });

    test('updates pristine state via useFormActions and useFormSelectors', async () => {
        const {getByRole, getByTestId} = await page.render(
            <Form>
                <FormStateProbe />
            </Form>
        );

        const pristine = getByTestId('form-pristine');
        await expect.element(pristine).toHaveTextContent('true');

        await userEvent.click(getByRole('button', {name: 'Mark dirty'}));
        await expect.element(pristine).toHaveTextContent('false');

        await userEvent.click(getByRole('button', {name: 'Mark pristine'}));
        await expect.element(pristine).toHaveTextContent('true');
    });
});
