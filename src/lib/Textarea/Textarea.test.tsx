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

import {Textarea} from './Textarea.tsx';

const ControlledTextareaDemo = () => {
    const [value, setValue] = useState('line 1');
    return (
        <Textarea
            aria-label="Controlled textarea"
            value={value}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setValue(event.target.value)}
        />
    );
};

describe('Textarea', () => {
    libraryAPITestCase(Textarea, 'Textarea');

    test('supports controlled and uncontrolled multiline editing and links prefix label', async () => {
        const {getByLabelText} = await page.render(<ControlledTextareaDemo />);
        const controlled = getByLabelText('Controlled textarea');
        await expect.element(controlled).toHaveValue('line 1');

        await userEvent.clear(controlled);
        await userEvent.type(controlled, 'first{Enter}second');
        await expect.element(controlled).toHaveValue('first\nsecond');

        const {container, getByLabelText: getUncontrolled} = await page.render(
            <Textarea
                id="bio-field"
                aria-label="Bio"
                prefix={IconEmail}
                defaultValue="hello world"
                placeholder="Write bio"
                cols={32}
                rows={5}
                wrap="hard"
                spellCheck={false}
                resize="vertical"
            />
        );
        expect(container.querySelector('label[for="bio-field"]')).not.toBeNull();
        const bio = getUncontrolled('Bio');
        const bioEl = bio.element() as HTMLTextAreaElement;
        await expect.element(bio).toHaveValue('hello world');
        await expect.element(bio).toHaveAttribute('placeholder', 'Write bio');
        await expect.element(bio).toHaveAttribute('cols', '32');
        await expect.element(bio).toHaveAttribute('rows', '5');
        await expect.element(bio).toHaveAttribute('wrap', 'hard');
        await expect.element(bio).toHaveAttribute('spellcheck', 'false');
        expect(getComputedStyle(bioEl).resize).toBe('vertical');
    });

    test('applies all resize CSS values via local theme variable', async () => {
        const modes = ['both', 'vertical', 'horizontal', 'none'] as const;
        const {getByLabelText, rerender} = await page.render(
            <Textarea aria-label="Resizable" resize="both" />
        );

        for (const mode of modes) {
            await rerender(<Textarea aria-label="Resizable" resize={mode} />);
            const el = getByLabelText('Resizable').element() as HTMLTextAreaElement;
            expect(getComputedStyle(el).resize).toBe(mode);
        }
    });

    test('handles disabled state, readOnly auto-select, and event callbacks', async () => {
        const {getByLabelText, rerender} = await page.render(
            <Textarea aria-label="Disabled area" disabled />
        );
        await expect.element(getByLabelText('Disabled area')).toBeDisabled();

        await rerender(
            <Textarea aria-label="ReadOnly area" readOnly defaultValue="Copy this text" />
        );
        const readOnlyEl = getByLabelText('ReadOnly area').element() as HTMLTextAreaElement;
        readOnlyEl.focus();
        readOnlyEl.setSelectionRange(0, 4);
        document.dispatchEvent(new Event('selectionchange'));
        expect(readOnlyEl.selectionStart).toBe(0);
        expect(readOnlyEl.selectionEnd).toBe('Copy this text'.length);

        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const onKeyDown = vi.fn();
        const onKeyUp = vi.fn();
        const onChange = vi.fn();

        await rerender(
            <Textarea
                key="events"
                aria-label="Events area"
                onFocus={onFocus}
                onBlur={onBlur}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
                onChange={onChange}
            />
        );
        const eventsInput = getByLabelText('Events area');
        await userEvent.click(eventsInput);
        await userEvent.type(eventsInput, 'z');
        await userEvent.tab();

        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onKeyDown).toHaveBeenCalledTimes(2);
        expect(onKeyUp).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    test('validates native constraints, sync/async/external validators, and displayIcon={false}', async () => {
        const {container, getByLabelText, rerender} = await page.render(
            <Textarea aria-label="Comment" required minLength={5} maxLength={8} />
        );
        const comment = getByLabelText('Comment');
        const commentEl = comment.element() as HTMLTextAreaElement;

        await userEvent.type(comment, 'abc');
        expect(commentEl.validity.tooShort).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await userEvent.type(comment, 'defghijkl');
        await expect.element(comment).toHaveValue('abcdefgh');
        expect(commentEl.checkValidity()).toBe(true);
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        const syncValidator = (value: unknown) =>
            String(value).includes('ok') ? '' : 'Missing ok';
        await rerender(<Textarea key="sync" aria-label="Sync area" validation={syncValidator} />);
        const syncInput = getByLabelText('Sync area');
        const syncEl = syncInput.element() as HTMLTextAreaElement;
        await userEvent.type(syncInput, 'nope');
        expect(syncEl.validationMessage).toBe('Missing ok');
        await userEvent.type(syncInput, ' ok');
        expect(syncEl.checkValidity()).toBe(true);

        const spy = vi.fn();
        const asyncValidator = async (value: unknown) => {
            spy(value);
            return String(value) === 'spam' ? 'Detected spam' : '';
        };
        await rerender(
            <Textarea key="async" aria-label="Async area" validation={asyncValidator} />
        );
        const asyncInput = getByLabelText('Async area');
        await userEvent.type(asyncInput, 'spam');
        expect(container.querySelector(`svg.${iconClasses.loading}`)).not.toBeNull();
        await expect
            .poll(() => (asyncInput.element() as HTMLTextAreaElement).validationMessage, {
                timeout: 2500,
            })
            .toBe('Detected spam');
        expect(spy).toHaveBeenCalledWith('spam');

        await rerender(
            <Textarea
                aria-label="External area"
                validation={ValidationState.error}
                errorMessage="Rejected note"
            />
        );
        expect(
            (getByLabelText('External area').element() as HTMLTextAreaElement).validationMessage
        ).toBe('Rejected note');
        expect(container.querySelector(`svg.${iconClasses.error}`)).not.toBeNull();

        await rerender(
            <Textarea
                aria-label="External area"
                validation={ValidationState.error}
                displayIcon={false}
            />
        );
        expect(container.querySelector('svg')).toBeNull();
    });

    test('serializes multiline values on Form submit and clears validation icon on Form reset', async () => {
        const handleSubmit = vi.fn();
        const {container, getByLabelText, getByRole} = await page.render(
            <Form onSubmit={handleSubmit}>
                <Textarea aria-label="Notes" name="notes" defaultValue="line A" required />
                <Button type="submit">Submit</Button>
                <Button type="reset">Reset</Button>
            </Form>
        );

        const notes = getByLabelText('Notes');
        await userEvent.clear(notes);
        await userEvent.type(notes, 'row 1{Enter}row 2');
        await userEvent.click(getByRole('button', {name: 'Submit'}));

        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit.mock.calls[0][1]).toEqual({notes: 'row 1\nrow 2'});
        expect(container.querySelector(`svg.${iconClasses.valid}`)).not.toBeNull();

        await userEvent.click(getByRole('button', {name: 'Reset'}));
        await expect.element(notes).toHaveValue('line A');
        await expect.poll(() => container.querySelector('svg')).toBeNull();
    });
});
