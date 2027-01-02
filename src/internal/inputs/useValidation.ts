import type {Dispatch, FormEvent, MutableRefObject, SetStateAction} from 'react';
import {useCallback, useMemo, useRef, useState} from 'react';
import AwesomeDebouncePromise from 'awesome-debounce-promise';

import type {ValidationProps, ValidatorFn} from './ValidationProps.ts';
import {ValidationState} from './ValidationProps.ts';
import {defaultValidator} from './defaultValidator.ts';
import type {FormControlElement} from './useHandleFormReset.ts';
import {useHandleFormReset} from './useHandleFormReset.ts';
import {getFormState} from './getFormState.ts';

type InputMode = 'interactive' | 'textual';

type UseValidationOptions<TElement extends FormControlElement> = ValidationProps & {
    hasValidators: boolean;
    inputRef?: MutableRefObject<TElement | null>;
    form?: string;
    onFormReset?: (inputElement: TElement) => void;
};

const getValue = <TEvent extends FormEvent, TElement extends FormControlElement>(
    event: TEvent,
    mode: InputMode
) => {
    return mode === 'interactive'
        ? (event.target as HTMLInputElement).checked
        : (event.target as TElement).value;
};

const useValidatorFn = <TEvent extends FormEvent, TElement extends FormControlElement>({
    validatorFn,
    reportValidity,
    setValidity,
    validationRunIdRef,
    lastTargetRef,
}: {
    validatorFn: ValidatorFn;
    reportValidity: (event: TEvent) => void;
    setValidity: Dispatch<SetStateAction<keyof typeof ValidationState>>;
    validationRunIdRef: MutableRefObject<number>;
    lastTargetRef: MutableRefObject<TElement | null>;
}) => {
    const createValidatorSync = useCallback(
        (mode: InputMode, event: TEvent) => {
            const target = event.target as TElement;
            validationRunIdRef.current += 1;
            lastTargetRef.current = target;
            const value = getValue(event, mode);
            const formState = getFormState(target.form);
            const validationError = validatorFn?.(value, target.validity, formState);
            target.setCustomValidity(validationError as string);
            reportValidity(event);
        },
        [validatorFn, reportValidity, validationRunIdRef, lastTargetRef]
    );

    const createValidatorExternal = useCallback(() => {}, []);

    const debouncedValidator = useMemo(
        () => AwesomeDebouncePromise(validatorFn!, 1000),
        [validatorFn]
    );

    const createValidatorAsync = useCallback(
        async (mode: InputMode, event: TEvent) => {
            const target = event.target as TElement;
            validationRunIdRef.current += 1;
            const currentRunId = validationRunIdRef.current;
            lastTargetRef.current = target;
            target.setCustomValidity('');

            const value = getValue(event, mode);
            const formState = getFormState(target.form);
            setValidity(ValidationState.inProgress);

            let validationError: string;
            try {
                validationError = await debouncedValidator(value, target.validity, formState);
            } catch (error) {
                validationError =
                    (error instanceof Error ? error.message : String(error ?? '')) ||
                    ValidationState.error;
            }

            // Ignore stale results if another validation or a form reset happened while awaiting.
            if (currentRunId !== validationRunIdRef.current) {
                return;
            }
            target.setCustomValidity(validationError);
            reportValidity(event);
        },
        [setValidity, debouncedValidator, reportValidity, validationRunIdRef, lastTargetRef]
    );

    return {createValidatorSync, createValidatorAsync, createValidatorExternal};
};

const createValidatorFn = (validation: ValidationProps['validation']): ValidatorFn => {
    if (typeof validation === 'function') {
        return validation;
    }
    return defaultValidator;
};

enum Modes {
    async = 'async',
    external = 'external',
    sync = 'sync',
}

const getMode = (validation: ValidationProps['validation']) => {
    if (validation?.constructor.name === 'AsyncFunction') {
        return Modes.async;
    } else if (typeof validation === 'string') {
        return Modes.external;
    }

    return Modes.sync;
};

export const useValidation = <
    TEvent extends FormEvent = FormEvent,
    TElement extends FormControlElement = HTMLInputElement,
>({
    validation,
    hasValidators,
    inputRef,
    form,
    onFormReset,
}: UseValidationOptions<TElement>) => {
    const validatorFn = createValidatorFn(validation);
    const mode = getMode(validation);
    const validationRunIdRef = useRef(0);
    const lastTargetRef = useRef<TElement | null>(null);

    const [validity, setValidity] = useState<keyof typeof ValidationState>(
        ValidationState.pristine
    );

    const handleValidationReset = useCallback(
        (inputElement: TElement | null) => {
            validationRunIdRef.current += 1;
            if (mode !== Modes.external) {
                // Fall back to `lastTargetRef` for callers that do not pass `inputRef`.
                (inputElement ?? lastTargetRef.current)?.setCustomValidity('');
            }
        },
        [mode]
    );

    useHandleFormReset(setValidity, {
        inputRef,
        form,
        onValidationReset: handleValidationReset,
        onNativeFormReset: onFormReset,
    });

    const reportValidity = useCallback(
        (event: TEvent) => {
            const isValid = (event.target as TElement).reportValidity();
            const ValidState = hasValidators ? ValidationState.valid : ValidationState.pristine;
            const nextValidationState = isValid ? ValidState : ValidationState.error;
            /**
             * Change state only when input has validators or is in the error state.
             * This is required to avoid always showing a green checkmark for input without validation.
             */
            (hasValidators || validity === ValidationState.error) &&
                setValidity(nextValidationState);
        },
        [hasValidators, validity]
    );

    const {createValidatorAsync, createValidatorSync, createValidatorExternal} = useValidatorFn<
        TEvent,
        TElement
    >({
        validatorFn,
        reportValidity,
        setValidity,
        validationRunIdRef,
        lastTargetRef,
    });

    const validateInteractive = useCallback(
        (event: TEvent) => {
            switch (mode) {
                case 'sync': {
                    return createValidatorSync('interactive', event);
                }
                case 'async': {
                    return createValidatorAsync('interactive', event);
                }
                case 'external': {
                    return createValidatorExternal();
                }
            }
        },
        [createValidatorAsync, createValidatorExternal, createValidatorSync, mode]
    );

    const validateTextual = useCallback(
        (event: TEvent) => {
            switch (mode) {
                case 'sync': {
                    return createValidatorSync('textual', event);
                }
                case 'async': {
                    return createValidatorAsync('textual', event);
                }
                case 'external': {
                    return createValidatorExternal();
                }
            }
        },
        [mode, createValidatorSync, createValidatorAsync, createValidatorExternal]
    );

    return {validateInteractive, validateTextual, validity, setValidity};
};
