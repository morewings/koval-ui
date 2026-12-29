import {describe, expect, test} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {InputText} from '@/lib/InputText';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {FormField} from './FormField.tsx';
import classes from './FormField.module.css';

describe('FormField', () => {
    libraryAPITestCase(FormField, 'FormField', {
        defaultProps: {
            label: 'Email',
            children: <InputText />,
        },
    });

    test('generates an id linking label to child input so clicking label focuses input', async () => {
        const {container, getByText, getByRole} = await page.render(
            <FormField label="Username">
                <InputText />
            </FormField>
        );

        const label = container.querySelector('label');
        const input = getByRole('textbox');
        const inputId = input.element().getAttribute('id');

        expect(inputId).toBeTruthy();
        expect(label?.getAttribute('for')).toBe(inputId);

        await userEvent.click(getByText('Username'));
        await expect.element(input).toHaveFocus();
    });

    test('preserves explicit child id for label and hint linkage', async () => {
        const {container, getByRole} = await page.render(
            <FormField label="Email" hint="We never share your email">
                <InputText id="custom-email" />
            </FormField>
        );

        const label = container.querySelector('label');
        const input = getByRole('textbox');
        const hint = container.querySelector('#custom-email-hint');

        expect(label?.getAttribute('for')).toBe('custom-email');
        await expect.element(input).toHaveAttribute('id', 'custom-email');
        await expect.element(input).toHaveAttribute('aria-describedby', 'custom-email-hint');
        expect(hint?.textContent).toBe('We never share your email');
    });

    test('omits aria-describedby and hint element when hint is not provided', async () => {
        const {container, getByRole} = await page.render(
            <FormField label="City">
                <InputText id="city-field" />
            </FormField>
        );

        const input = getByRole('textbox');
        expect(input.element().getAttribute('aria-describedby')).toBeNull();
        expect(container.querySelector('#city-field-hint')).toBeNull();
    });

    test('applies required class to label when required is set on FormField or child', async () => {
        const {container, rerender} = await page.render(
            <FormField label="Optional">
                <InputText />
            </FormField>
        );
        expect(container.querySelector('label')?.classList.contains(classes.required)).toBe(false);

        await rerender(
            <FormField label="Field required" required>
                <InputText />
            </FormField>
        );
        expect(container.querySelector('label')?.classList.contains(classes.required)).toBe(true);

        await rerender(
            <FormField label="Child required">
                <InputText required />
            </FormField>
        );
        expect(container.querySelector('label')?.classList.contains(classes.required)).toBe(true);
    });
});
