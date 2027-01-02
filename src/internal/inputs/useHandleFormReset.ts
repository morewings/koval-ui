import type {Dispatch, MutableRefObject} from 'react';
import {useCallback, useEffect, useRef} from 'react';

import {useCallbackRef} from '@/internal/hooks/useCallbackRef.ts';
import {useFormSelectors} from '@/lib/Form';

import {ValidationState} from './ValidationProps.ts';

export type FormControlElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export type UseHandleFormResetOptions<TElement extends FormControlElement = FormControlElement> = {
    inputRef?: MutableRefObject<TElement | null>;
    /** HTML `form` attribute value; re-attaches the native reset listener if the owner form changes. */
    form?: string;
    /** Runs whenever validation state resets (via `<Form>` pristine transition or native form reset). */
    onValidationReset?: (inputElement: TElement | null) => void;
    /** Runs only after a non-prevented native HTML form reset has restored `inputElement.value`. */
    onNativeFormReset?: (inputElement: TElement) => void;
};

export const useHandleFormReset = <TElement extends FormControlElement = FormControlElement>(
    setValidity: Dispatch<ValidationState>,
    {inputRef, form, onValidationReset, onNativeFormReset}: UseHandleFormResetOptions<TElement> = {}
) => {
    const {pristine} = useFormSelectors();
    const wasPristineRef = useRef(pristine);
    const onValidationResetRef = useCallbackRef(onValidationReset);
    const onNativeFormResetRef = useCallbackRef(onNativeFormReset);

    const resetValidationState = useCallback(
        (inputElement: TElement | null) => {
            setValidity(ValidationState.pristine);
            onValidationResetRef(inputElement);
        },
        [setValidity, onValidationResetRef]
    );

    useEffect(() => {
        const returnedToPristine = !wasPristineRef.current && pristine;
        wasPristineRef.current = pristine;

        if (returnedToPristine) {
            resetValidationState(inputRef?.current ?? null);
        }
    }, [pristine, inputRef, resetValidationState]);

    useEffect(() => {
        // Re-read `inputElement.form` whenever the `form` attribute changes.
        void form;
        const inputElement = inputRef?.current;
        const formElement = inputElement?.form;
        if (!inputElement || !formElement) {
            return;
        }

        let timeoutId: ReturnType<typeof setTimeout> | undefined;

        const handleNativeReset = (event: Event) => {
            if (timeoutId !== undefined) {
                clearTimeout(timeoutId);
            }
            // The native `reset` event fires before React's delegated `onReset` (which may call
            // `preventDefault()`) and before the browser restores `inputElement.value`.
            // Deferring one task ensures both have settled before syncing state.
            timeoutId = setTimeout(() => {
                timeoutId = undefined;
                if (event.defaultPrevented) {
                    return;
                }
                resetValidationState(inputElement);
                onNativeFormResetRef(inputElement);
            }, 0);
        };

        formElement.addEventListener('reset', handleNativeReset);
        return () => {
            formElement.removeEventListener('reset', handleNativeReset);
            if (timeoutId !== undefined) {
                clearTimeout(timeoutId);
            }
        };
    }, [inputRef, form, resetValidationState, onNativeFormResetRef]);
};
