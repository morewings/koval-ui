import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputColor} from './InputColor.tsx';
import colorClasses from './InputColor.module.css';

describe('InputColor', () => {
    libraryAPITestCase(InputColor, 'InputColor');

    test('displays placeholder without initial value and lowercased hex when value or defaultValue is set', async () => {
        const {container, rerender} = await page.render(
            <InputColor key="empty" aria-label="Empty color" />
        );
        expect(
            (container.querySelector(`label.${colorClasses.label}`) as HTMLLabelElement).textContent
        ).toBe('#??????');

        await rerender(
            <InputColor key="custom-ph" aria-label="Custom placeholder" placeholder="Pick hex" />
        );
        expect(
            (container.querySelector(`label.${colorClasses.label}`) as HTMLLabelElement).textContent
        ).toBe('Pick hex');

        await rerender(
            <InputColor key="default" aria-label="Default color" defaultValue="#AABBCC" />
        );
        expect(
            (container.querySelector(`label.${colorClasses.label}`) as HTMLLabelElement).textContent
        ).toBe('#aabbcc');

        await rerender(<InputColor key="value" aria-label="Value color" value="#11AA22" />);
        expect(
            (container.querySelector(`label.${colorClasses.label}`) as HTMLLabelElement).textContent
        ).toBe('#11aa22');
    });

    test('renders datalist when predefinedColors is provided and omits it when empty', async () => {
        const {container, rerender} = await page.render(
            <InputColor id="brand" aria-label="Brand color" predefinedColors={[]} />
        );
        expect(container.querySelector('datalist')).toBeNull();
        expect(
            (container.querySelector('input[type="color"]') as HTMLInputElement).hasAttribute(
                'list'
            )
        ).toBe(false);

        const colors = ['#ff0000', '#00ff00', '#0000ff'];
        await rerender(
            <InputColor id="brand" aria-label="Brand color" predefinedColors={colors} />
        );
        const inputEl = container.querySelector('input[type="color"]') as HTMLInputElement;
        expect(inputEl.getAttribute('list')).toBe('brand_predefinedColors');
        const options = Array.from(
            container.querySelectorAll('datalist#brand_predefinedColors option')
        ).map(opt => opt.getAttribute('value'));
        expect(options).toEqual(colors);
    });

    test('updates label and local CSS variables and fires onChange on blur', async () => {
        const onBlur = vi.fn();
        const onChange = vi.fn();
        const onFocus = vi.fn();

        const {container} = await page.render(
            <InputColor
                id="theme-color"
                aria-label="Theme color"
                defaultValue="#000000"
                onFocus={onFocus}
                onBlur={onBlur}
                onChange={onChange}
            />
        );
        const wrapper = container.querySelector(`.${colorClasses.wrapper}`) as HTMLElement;
        const inputEl = container.querySelector('input[type="color"]') as HTMLInputElement;
        const label = container.querySelector(`label.${colorClasses.label}`) as HTMLLabelElement;

        inputEl.focus();
        expect(onFocus).toHaveBeenCalledTimes(1);

        await userEvent.fill(page.elementLocator(inputEl), '#112233');
        expect(onChange).not.toHaveBeenCalled();

        await userEvent.tab();
        expect(label.textContent).toBe('#112233');
        expect(getComputedStyle(wrapper).getPropertyValue('--selected-color').trim()).toBe(
            '#112233'
        );
        expect(getComputedStyle(wrapper).getPropertyValue('--inverted-color').trim()).toBe(
            '#FFFFFF'
        );
        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    test('supports disabled, sync/external validation, displayIcon={false}, and revalidateOnFormChange', async () => {
        const {container, rerender} = await page.render(
            <InputColor key="disabled" aria-label="Disabled color" disabled />
        );
        await expect
            .element(page.elementLocator(container.querySelector('input[type="color"]')!))
            .toBeDisabled();

        const syncValidator = (value: unknown) =>
            String(value).toLowerCase() === '#ff0000' ? 'Red forbidden' : '';
        await rerender(
            <InputColor
                key="sync"
                aria-label="Sync color"
                defaultValue="#00ff00"
                validation={syncValidator}
            />
        );
        const syncEl = container.querySelector('input[type="color"]') as HTMLInputElement;
        await userEvent.fill(page.elementLocator(syncEl), '#ff0000');
        expect(syncEl.validationMessage).toBe('Red forbidden');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputColor
                key="external"
                aria-label="External color"
                validation={ValidationState.error}
                errorMessage="Unsupported color"
            />
        );
        expect(
            (container.querySelector('input[type="color"]') as HTMLInputElement).validationMessage
        ).toBe('Unsupported color');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputColor
                key="external"
                aria-label="External color"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();

        const crossValidator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) =>
            String(value).toLowerCase() === String(formState?.bg ?? '').toLowerCase()
                ? 'Same as background'
                : '';

        const {container: fContainer, getByLabelText} = await page.render(
            <Form>
                <input aria-label="Background" name="bg" defaultValue="#ffffff" />
                <InputColor
                    aria-label="Foreground"
                    name="fg"
                    defaultValue="#000000"
                    validation={crossValidator}
                    revalidateOnFormChange
                />
            </Form>
        );
        const bgInput = getByLabelText('Background');
        const fgEl = fContainer.querySelector('input[type="color"]') as HTMLInputElement;
        await userEvent.clear(bgInput);
        await userEvent.type(bgInput, '#000000');
        await userEvent.tab();
        await expect.poll(() => fgEl.validationMessage).toBe('Same as background');
        await expect
            .poll(() => fContainer.querySelector(`svg.${iconClasses.error}`))
            .not.toBeNull();
    });
});
