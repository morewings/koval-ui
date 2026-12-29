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

import {InputRange} from './InputRange.tsx';

const ControlledRangeDemo = () => {
    const [value, setValue] = useState(20);
    return (
        <InputRange
            aria-label="Controlled range"
            value={value}
            scaleUnit="px"
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setValue(Number(event.target.value))
            }
        />
    );
};

describe('InputRange', () => {
    libraryAPITestCase(InputRange, 'InputRange');

    test('renders default midpoint output with scaleUnit and links prefix label', async () => {
        const {container, rerender} = await page.render(
            <InputRange id="volume" aria-label="Volume" prefix={IconEmail} scaleUnit="%" />
        );

        expect(container.querySelector('label[for="volume"]')).not.toBeNull();
        expect(container.querySelector('output')?.textContent?.trim()).toBe('50 %');

        await rerender(<InputRange key="max50" aria-label="Half" max={50} />);
        expect(container.querySelector('output')?.textContent?.trim()).toBe('25');
    });

    test('updates output in controlled and uncontrolled modes and forwards attributes/callbacks', async () => {
        const {container, getByLabelText} = await page.render(<ControlledRangeDemo />);
        const controlled = getByLabelText('Controlled range');
        expect(container.querySelector('output')?.textContent?.trim()).toBe('20 px');

        await userEvent.fill(controlled, '75');
        await expect.element(controlled).toHaveValue('75');
        expect(container.querySelector('output')?.textContent?.trim()).toBe('75 px');

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onChange = vi.fn();

        const {
            container: uContainer,
            getByLabelText: getField,
            rerender,
        } = await page.render(
            <InputRange
                aria-label="Uncontrolled range"
                defaultValue={10}
                min={0}
                max={40}
                step={5}
                scaleUnit="ms"
                onFocus={onFocus}
                onBlur={onBlur}
                onChange={onChange}
            />
        );
        const slider = getField('Uncontrolled range');
        await expect.element(slider).toHaveAttribute('min', '0');
        await expect.element(slider).toHaveAttribute('max', '40');
        await expect.element(slider).toHaveAttribute('step', '5');
        expect(uContainer.querySelector('output')?.textContent?.trim()).toBe('10 ms');

        await userEvent.fill(slider, '30');
        await userEvent.tab();
        expect(uContainer.querySelector('output')?.textContent?.trim()).toBe('30 ms');
        expect(onFocus).toHaveBeenCalled();
        expect(onChange).toHaveBeenCalled();
        expect(onBlur).toHaveBeenCalled();

        await rerender(<InputRange key="disabled" aria-label="Disabled range" disabled />);
        await expect.element(getField('Disabled range')).toBeDisabled();
    });

    test('renders datalist scale marks when displayScale is enabled', async () => {
        const {container, rerender} = await page.render(
            <InputRange id="scale-default" aria-label="Scale default" displayScale={false} />
        );
        expect(container.querySelector('datalist')).toBeNull();

        await rerender(<InputRange id="scale-default" aria-label="Scale default" displayScale />);
        const defaultList = container.querySelector('datalist#scale-default-scale');
        expect(defaultList).not.toBeNull();
        expect(defaultList?.querySelectorAll('option')).toHaveLength(6);

        await rerender(
            <InputRange
                id="scale-custom"
                aria-label="Scale custom"
                min={0}
                max={100}
                bars={4}
                scaleUnit="%"
                displayScale
            />
        );
        const customOptions = Array.from(
            container.querySelectorAll('datalist#scale-custom-scale option')
        );
        expect(customOptions).toHaveLength(5);
        expect(customOptions.map(opt => opt.getAttribute('value'))).toEqual([
            '0',
            '25',
            '50',
            '75',
            '100',
        ]);
        expect(customOptions[2].getAttribute('label')).toBe('- 50%');
    });

    test('supports sync, debounced async, and external validation plus displayIcon={false}', async () => {
        const syncValidator = (value: unknown) => (Number(value) < 30 ? 'Too low' : '');

        const {container, getByLabelText, rerender} = await page.render(
            <InputRange
                key="sync"
                aria-label="Sync range"
                defaultValue={20}
                validation={syncValidator}
            />
        );
        const syncSlider = getByLabelText('Sync range');
        const syncEl = syncSlider.element() as HTMLInputElement;
        await userEvent.fill(syncSlider, '25');
        expect(syncEl.validationMessage).toBe('Too low');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.fill(syncSlider, '50');
        expect(syncEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return Number(value) > 80 ? 'Exceeds safe limit' : '';
        };
        await rerender(
            <InputRange key="async" aria-label="Async range" validation={asyncValidator} />
        );
        const asyncSlider = getByLabelText('Async range');
        await userEvent.fill(asyncSlider, '90');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => (asyncSlider.element() as HTMLInputElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Exceeds safe limit');
        expect(spy).toHaveBeenCalledWith('90');

        await rerender(
            <InputRange
                key="external"
                aria-label="External range"
                validation={ValidationState.error}
                errorMessage="Outside quota"
            />
        );
        expect(
            (getByLabelText('External range').element() as HTMLInputElement).validationMessage
        ).toBe('Outside quota');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputRange
                key="external"
                aria-label="External range"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector('svg')).toBeNull();
    });

    test('revalidates on sibling form change and submits/resets inside Form', async () => {
        const handleSubmit = vi.fn();
        const validator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) => (Number(value) > Number(formState?.limit ?? 100) ? 'Over limit' : '');

        const {container, getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <input aria-label="Limit" name="limit" defaultValue="80" />
                <InputRange
                    aria-label="Threshold"
                    name="threshold"
                    defaultValue={60}
                    validation={validator}
                    revalidateOnFormChange
                />
                <Button type="submit">Save</Button>
                <Button type="reset">Reset</Button>
            </Form>
        );

        const limitInput = getByLabelText('Limit');
        const thresholdEl = getByLabelText('Threshold').element() as HTMLInputElement;

        await userEvent.click(getByRole('button', {name: 'Save'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({limit: '80', threshold: '60'});

        await userEvent.clear(limitInput);
        await userEvent.type(limitInput, '40');
        await userEvent.tab();
        await expect.poll(() => thresholdEl.validationMessage).toBe('Over limit');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });
});
