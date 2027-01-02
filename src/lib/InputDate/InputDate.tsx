import type {ChangeEvent, FocusEvent} from 'react';
import {forwardRef, useCallback} from 'react';
import classNames from 'classnames';

import {IconCalendar} from '@/internal/Icons';
import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';
import type {NativePropsTextual, CallbackPropsTextual, ValidationProps} from '@/internal/inputs';
import {
    useRevalidateOnFormChange,
    useExternalValidation,
    useValidationIcon,
    ValidationState,
    useValidation,
} from '@/internal/inputs';
import {useInternalId} from '@/internal/hooks/useInternalId.ts';
import {useInternalRef} from '@/internal/hooks/useInternalRef.ts';
import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';

import classes from './InputDate.module.css';

export type Props = DataAttributes &
    LibraryProps &
    Omit<NativePropsTextual, 'maxLength' | 'minLength' | 'autoComplete' | 'inputMode' | 'pattern'> &
    CallbackPropsTextual &
    ValidationProps & {
        /**
         * Earliest date accepted in `YYYY-MM-DD` format
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/date#min
         * @see https://koval.support/docs/inputs
         */
        min?: string;
        /**
         * Latest date accepted in `YYYY-MM-DD` format
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/date#max
         */
        max?: string;
    };

const toDateString = (rawValue: Props['value'] | Props['defaultValue']) =>
    rawValue !== undefined ? String(rawValue) : '';

/**
 * @see https://koval.support/docs/inputs
 */
export const InputDate = forwardRef<HTMLInputElement, Props>(
    (
        {
            id: idProp,
            className,
            placeholder = 'YYYY-MM-DD',
            disabled,
            readOnly,
            value,
            onChange = () => {},
            onFocus = () => {},
            onBlur = () => {},
            onKeyDown = () => {},
            onKeyUp = () => {},
            defaultValue,
            revalidateOnFormChange,
            validation,
            errorMessage,
            displayIcon = true,
            ...nativeProps
        },
        ref
    ) => {
        const id = useInternalId(idProp);
        const inputRef = useInternalRef(ref);

        const isControlled = value !== undefined;
        const [uncontrolledValue, setUncontrolledValue] = useSyncedState(
            defaultValue,
            toDateString
        );
        const displayValue = isControlled ? toDateString(value) : uncontrolledValue;

        const hasValidators =
            Boolean(validation) ||
            Boolean(nativeProps.required) ||
            typeof nativeProps.min === 'string' ||
            typeof nativeProps.max === 'string';

        const handleFormReset = useCallback(
            (inputElement: HTMLInputElement) => {
                if (!isControlled) {
                    setUncontrolledValue(inputElement.value);
                }
            },
            [isControlled, setUncontrolledValue]
        );

        const {validateTextual, validity, setValidity} = useValidation({
            validation,
            hasValidators,
            inputRef,
            form: nativeProps.form,
            onFormReset: handleFormReset,
        });

        useExternalValidation({errorMessage, inputRef, setValidity, validation});
        useRevalidateOnFormChange(inputRef, validateTextual, revalidateOnFormChange);

        const ValidationIcon = useValidationIcon(validity);

        const handleChange = useCallback(
            (event: ChangeEvent<HTMLInputElement>) => {
                if (readOnly) {
                    return;
                }
                if (!isControlled) {
                    setUncontrolledValue(event.target.value);
                }
                onChange(event);
            },
            [isControlled, onChange, readOnly, setUncontrolledValue]
        );

        const handleInvalid = useCallback(() => {
            setValidity(ValidationState.error);
        }, [setValidity]);

        const handleFocus = useCallback(
            (event: FocusEvent<HTMLInputElement>) => {
                onFocus(event);
                if (!readOnly) {
                    try {
                        event.target.showPicker();
                    } catch {
                        // showPicker() throws NotAllowedError without transient user activation
                    }
                }
            },
            [onFocus, readOnly]
        );
        const handleBlur = useCallback(
            (event: FocusEvent<HTMLInputElement>) => {
                onBlur(event);
            },
            [onBlur]
        );

        const handleInput = useCallback(
            (event: ChangeEvent<HTMLInputElement>) => {
                if (readOnly) {
                    return;
                }
                validateTextual(event);
            },
            [readOnly, validateTextual]
        );

        return (
            <div
                className={classNames(
                    classes.wrapper,
                    {[classes.withValidationIcon]: displayIcon},
                    className
                )}>
                <div className={classes.toggle}>
                    <input
                        {...nativeProps}
                        id={id}
                        ref={inputRef}
                        className={classes.input}
                        type="date"
                        disabled={disabled}
                        readOnly={readOnly}
                        value={value}
                        defaultValue={defaultValue}
                        onChange={handleChange}
                        onInvalid={handleInvalid}
                        onInput={handleInput}
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        onKeyUp={onKeyUp}
                        onKeyDown={onKeyDown}
                    />
                    <label htmlFor={id} className={classes.icon}>
                        <IconCalendar />
                    </label>
                </div>
                <label htmlFor={readOnly ? undefined : id} className={classes.label}>
                    {displayValue || placeholder}
                </label>
                {displayIcon && validity && <ValidationIcon className={classes.validity} />}
            </div>
        );
    }
);

InputDate.displayName = 'InputDate';
