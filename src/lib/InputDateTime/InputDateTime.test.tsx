import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import iconClasses from '@/internal/Icons/Icon.module.css';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputDateTime} from './InputDateTime.tsx';

describe('InputDateTime', () => {
    libraryAPITestCase(InputDateTime, 'InputDateTime');

    test('splits controlled value across date and time inputs and defaults to T00:00', async () => {
        const {container, rerender} = await page.render(
            <InputDateTime aria-label="Empty datetime" />
        );
        const marionette = container.querySelector('input[type="text"]') as HTMLInputElement;
        const dateEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const timeEl = container.querySelector('input[type="time"]') as HTMLInputElement;
        expect(marionette.value).toBe('T00:00');
        expect(dateEl.value).toBe('');
        expect(timeEl.value).toBe('00:00');

        await rerender(<InputDateTime aria-label="Meeting" value="2026-06-15T14:30" />);
        await expect.poll(() => marionette.value).toBe('2026-06-15T14:30');
        await expect.poll(() => dateEl.value).toBe('2026-06-15');
        await expect.poll(() => timeEl.value).toBe('14:30');
    });

    test('recombines child edits and cleans up change listener across rerenders', async () => {
        const firstOnChange = vi.fn();
        const secondOnChange = vi.fn();

        const {container, rerender} = await page.render(
            <InputDateTime aria-label="Schedule" onChange={firstOnChange} />
        );
        const marionette = container.querySelector('input[type="text"]') as HTMLInputElement;
        const dateEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const timeEl = container.querySelector('input[type="time"]') as HTMLInputElement;

        await userEvent.fill(page.elementLocator(dateEl), '2026-08-10');
        await expect.poll(() => marionette.value).toBe('2026-08-10T00:00');
        firstOnChange.mockClear();

        await rerender(<InputDateTime aria-label="Schedule" onChange={secondOnChange} />);
        secondOnChange.mockClear();

        await userEvent.fill(page.elementLocator(timeEl), '16:45');
        await expect.poll(() => marionette.value).toBe('2026-08-10T16:45');
        await expect.poll(() => secondOnChange.mock.calls.length).toBe(1);
        expect(firstOnChange).not.toHaveBeenCalled();
    });

    test('forwards validity state, respects displayIcon={false}, and supports sync/async/external validation', async () => {
        const syncValidator = (value: unknown) =>
            String(value).startsWith('2026-01-01') ? 'Blocked date' : '';

        const {container, rerender} = await page.render(
            <InputDateTime key="sync" aria-label="Sync dt" validation={syncValidator} />
        );
        const marionette = container.querySelector('input[type="text"]') as HTMLInputElement;
        const dateEl = container.querySelector('input[type="date"]') as HTMLInputElement;

        await userEvent.fill(page.elementLocator(dateEl), '2026-01-01');
        await expect.poll(() => marionette.validationMessage).toBe('Blocked date');
        await expect.poll(() => container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.fill(page.elementLocator(dateEl), '2026-02-02');
        await expect.poll(() => marionette.checkValidity()).toBe(true);
        await expect.poll(() => container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return String(value) === '2026-12-31T23:59' ? 'Year-end blackout' : '';
        };
        await rerender(
            <InputDateTime key="async" aria-label="Async dt" validation={asyncValidator} />
        );
        const asyncMarionette = container.querySelector('input[type="text"]') as HTMLInputElement;
        const asyncDate = container.querySelector('input[type="date"]') as HTMLInputElement;
        const asyncTime = container.querySelector('input[type="time"]') as HTMLInputElement;

        await userEvent.fill(page.elementLocator(asyncDate), '2026-12-31');
        await userEvent.fill(page.elementLocator(asyncTime), '23:59');
        await expect
            .poll(() => container.querySelector(`svg.${iconClasses.loading}`))
            .not.toBeNull();
        await expect
            .poll(() => asyncMarionette.validationMessage, {timeout: 2500})
            .toBe('Year-end blackout');
        expect(spy).toHaveBeenCalledWith('2026-12-31T23:59');

        await rerender(
            <InputDateTime
                key="external"
                aria-label="External dt"
                validation={ValidationState.error}
                errorMessage="Unavailable"
                displayIcon={false}
            />
        );
        const extMarionette = container.querySelector('input[type="text"]') as HTMLInputElement;
        expect(extMarionette.validationMessage).toBe('Unavailable');
        expect(extMarionette.hasAttribute('displayicon')).toBe(false);
        expect(extMarionette.hasAttribute('displayIcon')).toBe(false);
        expect(container.querySelector(`svg.${iconClasses.error}`)).toBeNull();
    });

    test('submits combined datetime value inside Form', async () => {
        const handleSubmit = vi.fn();
        const {container, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputDateTime aria-label="Appointment" name="appointment" required />
                <Button type="submit">Book</Button>
            </Form>
        );
        const dateEl = container.querySelector('input[type="date"]') as HTMLInputElement;
        const timeEl = container.querySelector('input[type="time"]') as HTMLInputElement;

        await userEvent.fill(page.elementLocator(dateEl), '2026-07-04');
        await userEvent.fill(page.elementLocator(timeEl), '11:20');
        await expect
            .poll(() => (container.querySelector('input[type="text"]') as HTMLInputElement).value)
            .toBe('2026-07-04T11:20');

        await userEvent.click(getByRole('button', {name: 'Book'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({appointment: '2026-07-04T11:20'});
    });
});
