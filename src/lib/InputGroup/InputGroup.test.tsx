import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {InputCheckbox} from '@/lib/InputCheckbox';
import {InputRadio} from '@/lib/InputRadio';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputGroup} from './InputGroup.tsx';
import classes from './InputGroup.module.css';

describe('InputGroup', () => {
    libraryAPITestCase(InputGroup, 'InputGroup', {
        defaultProps: {
            name: 'plan',
            label: 'Plan',
            children: [
                <InputRadio key="a" value="a" label="Option A" />,
                <InputRadio key="b" value="b" label="Option B" />,
            ],
        },
    });

    test('renders fieldset, legend label, and optional hint', async () => {
        const {container, rerender} = await page.render(
            <InputGroup name="plan" label="Choose plan" hint="Pick one option">
                <InputRadio value="free" label="Free" />
                <InputRadio value="pro" label="Pro" />
            </InputGroup>
        );

        const fieldset = container.querySelector('fieldset');
        const legend = container.querySelector('legend');
        expect(fieldset).not.toBeNull();
        expect(legend?.textContent).toBe('Choose plan');
        expect(container.querySelector(`.${classes.hint}`)?.textContent).toBe('Pick one option');

        await rerender(
            <InputGroup name="plan" label="Choose plan">
                <InputRadio value="free" label="Free" />
                <InputRadio value="pro" label="Pro" />
            </InputGroup>
        );
        expect(container.querySelector(`.${classes.hint}`)).toBeNull();
    });

    test('clones name and onChange onto child inputs', async () => {
        const handleChange = vi.fn();
        const {getByLabelText} = await page.render(
            <InputGroup name="delivery" label="Delivery" onChange={handleChange}>
                <InputRadio value="standard" label="Standard" />
                <InputRadio value="express" label="Express" />
            </InputGroup>
        );

        const standard = getByLabelText('Standard');
        const express = getByLabelText('Express');

        await expect.element(standard).toHaveAttribute('name', 'delivery');
        await expect.element(express).toHaveAttribute('name', 'delivery');

        await userEvent.click(express);
        expect(handleChange).toHaveBeenCalledTimes(1);
        expect(handleChange.mock.calls[0][0].target.value).toBe('express');
        await expect.element(express).toBeChecked();
    });

    test('propagates disabled and required while preserving explicit child overrides', async () => {
        const {container, getByLabelText} = await page.render(
            <InputGroup name="prefs" label="Preferences" disabled required>
                <InputCheckbox value="a" label="Inherits both" />
                <InputCheckbox value="b" label="Overrides disabled" disabled={false} />
                <InputCheckbox value="c" label="Overrides required" required={false} />
            </InputGroup>
        );

        const fieldset = container.querySelector('fieldset');
        const legend = container.querySelector('legend');
        expect(fieldset?.disabled).toBe(true);
        expect(legend?.classList.contains(classes.disabled)).toBe(true);

        const inherits = getByLabelText('Inherits both').element() as HTMLInputElement;
        const overridesDisabled = getByLabelText(
            'Overrides disabled'
        ).element() as HTMLInputElement;
        const overridesRequired = getByLabelText(
            'Overrides required'
        ).element() as HTMLInputElement;

        expect(inherits.disabled).toBe(true);
        expect(inherits.required).toBe(true);
        expect(overridesDisabled.hasAttribute('disabled')).toBe(false);
        expect(overridesDisabled.required).toBe(true);
        expect(overridesRequired.disabled).toBe(true);
        expect(overridesRequired.required).toBe(false);
    });
});
