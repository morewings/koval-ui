import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {timeout, ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputTime} from './InputTime.tsx';
import timeClasses from './InputTime.module.css';

const ControlledTimeDemo = () => {
    const [value, setValue] = useState('09:30');
    return (
        <InputTime
            aria-label="Controlled time"
            value={value}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        />
    );
};

describe('InputTime', () => {
    libraryAPITestCase(InputTime, 'InputTime');

    test('supports controlled and uncontrolled HH:MM updates, IconClock focus click, disabled, and callbacks', async () => {
        const {getByLabelText} = await page.render(<ControlledTimeDemo />);
        const controlled = getByLabelText('Controlled time');
        await expect.element(controlled).toHaveValue('09:30');
        await userEvent.fill(controlled, '14:45');
        await expect.element(controlled).toHaveValue('14:45');

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onKeyDown = vi.fn();
        const onKeyUp = vi.fn();
        const onChange = vi.fn();

        const {
            container,
            getByLabelText: getField,
            rerender,
        } = await page.render(
            <InputTime
                aria-label="Alarm"
                defaultValue="08:00"
                onFocus={onFocus}
                onBlur={onBlur}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
                onChange={onChange}
            />
        );
        const alarm = getField('Alarm');
        const alarmEl = alarm.element() as HTMLInputElement;
        const clockIcon = container.querySelector(`svg.${timeClasses.icon}`) as SVGSVGElement;

        await userEvent.click(clockIcon);
        expect(document.activeElement).toBe(alarmEl);
        await userEvent.fill(alarm, '10:15');
        alarmEl.blur();
        alarmEl.focus();
        await userEvent.keyboard('{ArrowUp}');
        alarmEl.blur();

        expect(onFocus).toHaveBeenCalled();
        expect(onChange).toHaveBeenCalled();
        expect(onKeyDown).toHaveBeenCalled();
        expect(onKeyUp).toHaveBeenCalled();
        expect(onBlur).toHaveBeenCalled();

        await rerender(<InputTime key="disabled" aria-label="Disabled time" disabled />);
        await expect.element(getField('Disabled time')).toBeDisabled();
    });

    test('validates required, min/max, sync, debounced async, and external states plus displayIcon={false}', async () => {
        const {container, getByLabelText, rerender} = await page.render(
            <InputTime key="native" aria-label="Shift" required min="09:00" max="17:00" />
        );
        const nativeInput = getByLabelText('Shift');
        const nativeEl = nativeInput.element() as HTMLInputElement;

        await userEvent.fill(nativeInput, '07:30');
        expect(nativeEl.validity.rangeUnderflow).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.fill(nativeInput, '19:00');
        expect(nativeEl.validity.rangeOverflow).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.fill(nativeInput, '12:00');
        expect(nativeEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.fill(nativeInput, '');
        expect(nativeEl.validity.valueMissing).toBe(true);

        const syncValidator = (value: unknown) => (value === '00:00' ? 'Midnight not allowed' : '');
        await rerender(<InputTime key="sync" aria-label="Sync time" validation={syncValidator} />);
        const syncInput = getByLabelText('Sync time');
        await userEvent.fill(syncInput, '00:00');
        expect((syncInput.element() as HTMLInputElement).validationMessage).toBe(
            'Midnight not allowed'
        );
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return value === '13:13' ? 'Slot unavailable' : '';
        };
        await rerender(
            <InputTime key="async" aria-label="Async time" validation={asyncValidator} />
        );
        const asyncInput = getByLabelText('Async time');
        await userEvent.fill(asyncInput, '13:13');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => (asyncInput.element() as HTMLInputElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Slot unavailable');
        expect(spy).toHaveBeenCalledWith('13:13');

        await rerender(
            <InputTime
                key="external"
                aria-label="External time"
                validation={ValidationState.error}
                errorMessage="Outside hours"
            />
        );
        expect(
            (getByLabelText('External time').element() as HTMLInputElement).validationMessage
        ).toBe('Outside hours');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <InputTime
                key="external"
                aria-label="External time"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('revalidates on sibling form change and submits/resets inside Form', async () => {
        const handleSubmit = vi.fn();
        const validator = (
            value: unknown,
            _validity: ValidityState,
            formState?: Record<string, FormDataEntryValue>
        ) =>
            formState?.start && String(value) <= String(formState.start)
                ? 'End must be after start'
                : '';

        const {container, getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputTime aria-label="Start" name="start" defaultValue="09:00" />
                <InputTime
                    aria-label="End"
                    name="end"
                    defaultValue="10:00"
                    validation={validator}
                    revalidateOnFormChange
                />
                <Button type="submit">Save</Button>
                <Button type="reset">Reset</Button>
            </Form>
        );

        await userEvent.click(getByRole('button', {name: 'Save'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({start: '09:00', end: '10:00'});

        const startInput = getByLabelText('Start');
        const endEl = getByLabelText('End').element() as HTMLInputElement;
        await userEvent.fill(startInput, '11:00');
        await userEvent.tab();
        await expect.poll(() => endEl.validationMessage).toBe('End must be after start');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(startInput).toHaveValue('09:00');
        expect(endEl.validationMessage).toBe('');
        expect(endEl.checkValidity()).toBe(true);
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).toBeNull();

        await userEvent.click(getByRole('button', {name: 'Save'}));
        expect(handleSubmit).toHaveBeenCalledTimes(2);
        expect(handleSubmit.mock.calls[1][1]).toEqual({start: '09:00', end: '10:00'});
    });

    test('resets value and validation icon inside a native HTML form', async () => {
        const {container, getByLabelText, getByRole} = await page.render(
            <form>
                <InputTime
                    aria-label="Native time"
                    name="nativeTime"
                    defaultValue="08:30"
                    required
                />
                <button type="reset">Reset</button>
            </form>
        );
        const input = getByLabelText('Native time');

        await userEvent.fill(input, '14:15');
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(input).toHaveValue('08:30');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.valid}`)).toBeNull();
    });

    test('clears invalid error icon on reset inside a native HTML form', async () => {
        const {container, getByRole} = await page.render(
            <form>
                <InputTime aria-label="Required time" name="requiredTime" required />
                <button type="submit">Send</button>
                <button type="reset">Reset</button>
            </form>
        );

        await userEvent.click(getByRole('button', {name: 'Send'}));
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('preserves value and validation state when form reset is prevented', async () => {
        const {container, getByLabelText, getByRole} = await page.render(
            <Form onReset={event => event.preventDefault()}>
                <InputTime
                    aria-label="Prevented time"
                    name="preventedTime"
                    defaultValue="08:00"
                    required
                />
                <Button type="reset">Reset</Button>
            </Form>
        );
        const input = getByLabelText('Prevented time');

        await userEvent.fill(input, '15:45');
        await userEvent.click(getByRole('button', {name: 'Reset'}));

        await expect.element(input).toHaveValue('15:45');
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();
    });

    test('ignores stale async validation results after Form reset', async () => {
        const asyncValidator = async (value: unknown) =>
            value === '13:13' ? 'Slot unavailable' : '';

        const {container, getByLabelText, getByRole} = await page.render(
            <Form>
                <InputTime
                    aria-label="Async reset time"
                    name="asyncTime"
                    defaultValue="08:00"
                    validation={asyncValidator}
                />
                <Button type="reset">Reset</Button>
            </Form>
        );
        const input = getByLabelText('Async reset time');

        await userEvent.fill(input, '13:13');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.poll(() => container.querySelector(`svg.${iconClasses.loading}`)).toBeNull();

        await timeout(1200);
        expect((input.element() as HTMLInputElement).validationMessage).toBe('');
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });
});
