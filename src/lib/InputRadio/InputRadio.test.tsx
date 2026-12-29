import type {ChangeEvent} from 'react';
import {useState} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {Button} from '@/lib/Button';
import {Form} from '@/lib/Form';
import {InputGroup} from '@/lib/InputGroup';
import {ValidationState} from '@/internal/inputs';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {InputRadio} from './InputRadio.tsx';
import radioClasses from './InputRadio.module.css';

const ControlledRadioDemo = () => {
    const [selected, setSelected] = useState('a');
    return (
        <div>
            <InputRadio
                name="choice"
                value="a"
                label="Option A"
                checked={selected === 'a'}
                onChange={(event: ChangeEvent<HTMLInputElement>) => setSelected(event.target.value)}
            />
            <InputRadio
                name="choice"
                value="b"
                label="Option B"
                checked={selected === 'b'}
                onChange={(event: ChangeEvent<HTMLInputElement>) => setSelected(event.target.value)}
            />
        </div>
    );
};

describe('InputRadio', () => {
    libraryAPITestCase(InputRadio, 'InputRadio');

    test('does not leak unused ValidationProps onto the radio input element', async () => {
        const {getByLabelText} = await page.render(
            <InputRadio
                label="Clean radio"
                validation={ValidationState.error}
                errorMessage="Ignored"
                displayIcon={false}
                revalidateOnFormChange
            />
        );
        const inputEl = getByLabelText('Clean radio').element() as HTMLInputElement;
        expect(inputEl.hasAttribute('validation')).toBe(false);
        expect(inputEl.hasAttribute('errormessage')).toBe(false);
        expect(inputEl.hasAttribute('errorMessage')).toBe(false);
        expect(inputEl.hasAttribute('displayicon')).toBe(false);
        expect(inputEl.hasAttribute('displayIcon')).toBe(false);
        expect(inputEl.hasAttribute('revalidateonformchange')).toBe(false);
        expect(inputEl.hasAttribute('revalidateOnFormChange')).toBe(false);
    });

    test('supports controlled and uncontrolled selection, label click, required class, disabled, and callbacks', async () => {
        const {getByLabelText} = await page.render(<ControlledRadioDemo />);
        const optionA = getByLabelText('Option A');
        const optionB = getByLabelText('Option B');
        expect((optionA.element() as HTMLInputElement).checked).toBe(true);
        expect((optionB.element() as HTMLInputElement).checked).toBe(false);

        await userEvent.click(optionB);
        expect((optionA.element() as HTMLInputElement).checked).toBe(false);
        expect((optionB.element() as HTMLInputElement).checked).toBe(true);

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onChange = vi.fn();

        const {
            container,
            getByLabelText: getField,
            rerender,
        } = await page.render(
            <InputRadio
                id="r-req"
                label="Required choice"
                name="reqGroup"
                value="yes"
                defaultChecked={false}
                required
                onFocus={onFocus}
                onBlur={onBlur}
                onChange={onChange}
            />
        );
        const label = container.querySelector('label[for="r-req"]') as HTMLLabelElement;
        expect(label.classList.contains(radioClasses.required)).toBe(true);

        await userEvent.click(label);
        await userEvent.tab();
        expect((getField('Required choice').element() as HTMLInputElement).checked).toBe(true);
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledTimes(1);

        await rerender(<InputRadio key="disabled" label="Disabled radio" disabled />);
        await expect.element(getField('Disabled radio')).toBeDisabled();
    });

    test('enforces mutual exclusivity, native required group validity, and Form serialization', async () => {
        const handleSubmit = vi.fn();
        const {getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <InputGroup label="Plan" name="plan" required>
                    <InputRadio label="Free" value="free" />
                    <InputRadio label="Pro" value="pro" />
                </InputGroup>
                <Button type="submit">Continue</Button>
            </Form>
        );

        const freeRadio = getByLabelText('Free');
        const proRadio = getByLabelText('Pro');
        const freeEl = freeRadio.element() as HTMLInputElement;
        const proEl = proRadio.element() as HTMLInputElement;

        expect(freeEl.checkValidity()).toBe(false);
        expect(proEl.checkValidity()).toBe(false);

        await userEvent.click(freeRadio);
        expect(freeEl.checked).toBe(true);
        expect(proEl.checked).toBe(false);
        expect(freeEl.checkValidity()).toBe(true);
        expect(proEl.checkValidity()).toBe(true);

        await userEvent.click(proRadio);
        expect(freeEl.checked).toBe(false);
        expect(proEl.checked).toBe(true);

        await userEvent.click(getByRole('button', {name: 'Continue'}));
        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({plan: 'pro'});
    });
});
