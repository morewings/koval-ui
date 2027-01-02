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

import {Select} from './Select.tsx';
import selectClasses from './Select.module.css';

const ControlledSelectDemo = () => {
    const [value, setValue] = useState('b');
    return (
        <Select
            aria-label="Controlled select"
            value={value}
            onChange={(event: ChangeEvent<HTMLSelectElement>) => setValue(event.target.value)}>
            <option value="a">Alpha</option>
            <option value="b">Beta</option>
            <option value="c">Gamma</option>
        </Select>
    );
};

describe('Select', () => {
    libraryAPITestCase(Select, 'Select');

    test('renders single-select with IconExpand, prefix label, optgroup, and controlled/uncontrolled selection', async () => {
        const {getByLabelText} = await page.render(<ControlledSelectDemo />);
        const controlled = getByLabelText('Controlled select');
        await expect.element(controlled).toHaveValue('b');
        await userEvent.selectOptions(controlled, 'c');
        await expect.element(controlled).toHaveValue('c');

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onChange = vi.fn();

        const {
            container,
            getByLabelText: getField,
            rerender,
        } = await page.render(
            <Select
                id="city-select"
                aria-label="City"
                prefix={IconEmail}
                defaultValue="kyiv"
                size={20}
                onFocus={onFocus}
                onBlur={onBlur}
                onChange={onChange}>
                <optgroup label="Ukraine">
                    <option value="kyiv">Kyiv</option>
                    <option value="lviv">Lviv</option>
                </optgroup>
                <option value="odesa">Odesa</option>
            </Select>
        );
        expect(container.querySelector('label[for="city-select"]')).not.toBeNull();
        expect(container.querySelector(`svg.${selectClasses.icon}`)).not.toBeNull();
        expect(container.querySelector('optgroup[label="Ukraine"]')).not.toBeNull();

        const city = getField('City');
        (city.element() as HTMLSelectElement).focus();
        await userEvent.selectOptions(city, 'lviv');
        await userEvent.tab();
        await expect.element(city).toHaveValue('lviv');
        expect(onFocus).toHaveBeenCalled();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalled();

        await rerender(
            <Select key="disabled" aria-label="Disabled select" disabled>
                <option value="x">X</option>
            </Select>
        );
        await expect.element(getField('Disabled select')).toBeDisabled();
    });

    test('omits IconExpand and supports multi-selection when multiple is true', async () => {
        const onChange = vi.fn();
        const {container, getByLabelText} = await page.render(
            <Select aria-label="Tags" multiple onChange={onChange}>
                <option value="a">A</option>
                <option value="b">B</option>
                <option value="c">C</option>
            </Select>
        );

        expect(container.querySelector(`svg.${selectClasses.icon}`)).toBeNull();
        const select = getByLabelText('Tags');
        await userEvent.selectOptions(select, ['a', 'c']);
        const selected = Array.from((select.element() as HTMLSelectElement).selectedOptions).map(
            opt => opt.value
        );
        expect(selected).toEqual(['a', 'c']);
        expect(onChange).toHaveBeenCalled();
    });

    test('validates required, sync, debounced async, and external states and respects displayIcon={false}', async () => {
        const {container, getByLabelText, rerender} = await page.render(
            <Select key="required" aria-label="Country" required defaultValue="">
                <option value="">Choose...</option>
                <option value="ua">Ukraine</option>
            </Select>
        );
        const country = getByLabelText('Country');
        const countryEl = country.element() as HTMLSelectElement;

        await userEvent.selectOptions(country, 'ua');
        expect(countryEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.selectOptions(country, '');
        expect(countryEl.validity.valueMissing).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const syncValidator = (value: unknown) => (value === 'blocked' ? 'Unavailable option' : '');
        await rerender(
            <Select key="sync" aria-label="Sync select" validation={syncValidator}>
                <option value="ok">OK</option>
                <option value="blocked">Blocked</option>
            </Select>
        );
        const syncSelect = getByLabelText('Sync select');
        await userEvent.selectOptions(syncSelect, 'blocked');
        expect((syncSelect.element() as HTMLSelectElement).validationMessage).toBe(
            'Unavailable option'
        );
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return value === 'full' ? 'Capacity full' : '';
        };
        await rerender(
            <Select key="async" aria-label="Async select" validation={asyncValidator}>
                <option value="open">Open</option>
                <option value="full">Full</option>
            </Select>
        );
        const asyncSelect = getByLabelText('Async select');
        await userEvent.selectOptions(asyncSelect, 'full');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => (asyncSelect.element() as HTMLSelectElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Capacity full');
        expect(spy).toHaveBeenCalledWith('full');

        await rerender(
            <Select
                key="external"
                aria-label="External select"
                validation={ValidationState.error}
                errorMessage="Invalid choice"
                displayIcon={false}>
                <option value="1">One</option>
            </Select>
        );
        const externalEl = getByLabelText('External select').element() as HTMLSelectElement;
        expect(externalEl.validationMessage).toBe('Invalid choice');
        expect(externalEl.hasAttribute('displayicon')).toBe(false);
        expect(externalEl.hasAttribute('displayIcon')).toBe(false);
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('revalidates on sibling form change and serializes/resets inside Form', async () => {
        const handleSubmit = vi.fn();
        const validator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) => (value === 'express' && formState?.region === 'remote' ? 'No express' : '');

        const {container, getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <Select aria-label="Region" name="region" defaultValue="local">
                    <option value="local">Local</option>
                    <option value="remote">Remote</option>
                </Select>
                <Select
                    aria-label="Shipping"
                    name="shipping"
                    defaultValue="express"
                    validation={validator}
                    revalidateOnFormChange>
                    <option value="express">Express</option>
                    <option value="standard">Standard</option>
                </Select>
                <Button type="submit">Send</Button>
                <Button type="reset">Reset</Button>
            </Form>
        );

        const region = getByLabelText('Region');
        const shippingEl = getByLabelText('Shipping').element() as HTMLSelectElement;

        await userEvent.click(getByRole('button', {name: 'Send'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({region: 'local', shipping: 'express'});

        await userEvent.selectOptions(region, 'remote');
        await expect.poll(() => shippingEl.validationMessage).toBe('No express');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(region).toHaveValue('local');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('applies customizable base-select styles modeled on MenuActions for single-select only', async () => {
        const {container, getByLabelText} = await page.render(
            <div>
                <Select aria-label="Modern select" defaultValue="b">
                    <option value="a">Alpha</option>
                    <option value="b">Beta</option>
                    <option value="c" disabled>
                        Gamma
                    </option>
                </Select>
                <Select aria-label="Multiple select" multiple>
                    <option value="x">X</option>
                    <option value="y">Y</option>
                </Select>
            </div>
        );

        const singleSelect = getByLabelText('Modern select').element() as HTMLSelectElement;
        const multipleSelect = getByLabelText('Multiple select').element() as HTMLSelectElement;

        if (CSS.supports('appearance', 'base-select')) {
            const singleStyle = getComputedStyle(singleSelect);
            const multipleStyle = getComputedStyle(multipleSelect);
            expect(singleStyle.appearance).toBe('base-select');
            expect(multipleStyle.appearance).not.toBe('base-select');

            const pickerIconStyle = getComputedStyle(singleSelect, '::picker-icon');
            expect(pickerIconStyle.display).toBe('none');

            const pickerStyle = getComputedStyle(singleSelect, '::picker(select)');
            expect(pickerStyle.borderRadius).toBe('6px');
            expect(pickerStyle.borderTopWidth).toBe('3px');
            expect(pickerStyle.paddingTop).toBe('0px');

            const options = container.querySelectorAll('select[aria-label="Modern select"] option');
            const firstOptionStyle = getComputedStyle(options[0]);
            const checkedOptionStyle = getComputedStyle(options[1]);
            const disabledOptionStyle = getComputedStyle(options[2]);

            expect(firstOptionStyle.borderTopStyle).toBe('none');
            expect(firstOptionStyle.paddingTop).toBe('12px');
            expect(firstOptionStyle.fontSize).toBe('14px');
            expect(firstOptionStyle.fontWeight).toBe('500');

            expect(checkedOptionStyle.borderTopWidth).toBe('1px');
            expect(getComputedStyle(options[1], '::checkmark').content).toBe('"⬅︎"');
            expect(disabledOptionStyle.cursor).toBe('not-allowed');
            expect(disabledOptionStyle.backgroundColor).toBe('rgb(255, 255, 255)');
        }
    });
});
