import type {ChangeEvent, FC, SelectHTMLAttributes, ReactNode} from 'react';
import {forwardRef, useCallback, useMemo} from 'react';
import classNames from 'classnames';
import {useLocalTheme} from 'css-vars-hook';

import {IconExpand} from '@/internal/Icons';
import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';
import type {
    NativePropsInteractive,
    CallbackPropsTextual,
    ValidationProps,
} from '@/internal/inputs';
import {useExternalValidation} from '@/internal/inputs';
import {useRevalidateOnFormChange} from '@/internal/inputs';
import {ValidationState, useValidationIcon, useValidation} from '@/internal/inputs';
import {useInternalId} from '@/internal/hooks/useInternalId.ts';
import {useInternalRef} from '@/internal/hooks/useInternalRef.ts';

import classes from './Select.module.css';

export type Props = DataAttributes &
    LibraryProps &
    NativePropsInteractive &
    CallbackPropsTextual<HTMLSelectElement> &
    ValidationProps & {
        /** Option elements (`<option>` or `<optgroup>`) rendered inside the select */
        children?: ReactNode;
        /**
         * Optional icon component rendered before the select value
         * @see https://koval.support/docs/icons
         */
        prefix?: FC;
        /**
         * Allow selecting multiple options
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/select#multiple
         */
        multiple?: SelectHTMLAttributes<HTMLSelectElement>['multiple'];
        /**
         * Define the width of the input in characters
         */
        size?: SelectHTMLAttributes<HTMLSelectElement>['size'];
    };

/**
 * @see https://koval.support/docs/inputs
 */
export const Select = forwardRef<HTMLSelectElement, Props>(
    (
        {
            prefix: Prefix,
            className,
            disabled,
            value,
            defaultValue,
            onChange = () => {},
            onFocus = () => {},
            onBlur = () => {},
            onKeyDown = () => {},
            onKeyUp = () => {},
            id,
            multiple,
            children,
            size = 16,
            revalidateOnFormChange,
            validation,
            errorMessage,
            displayIcon = true,
            ...nativeProps
        },
        ref
    ) => {
        const {LocalRoot} = useLocalTheme();
        const theme = useMemo(
            () => ({
                'select-width': `${size}ch`,
            }),
            [size]
        );

        const hasValidators = Boolean(validation) || Boolean(nativeProps.required);

        const {validateTextual, validity, setValidity} = useValidation({validation, hasValidators});

        const inputRef = useInternalRef(ref);
        useRevalidateOnFormChange(inputRef, validateTextual, revalidateOnFormChange);
        useExternalValidation({errorMessage, inputRef, setValidity, validation});

        const ValidationIcon = useValidationIcon(validity);
        const handleChange = useCallback(
            (event: ChangeEvent<HTMLSelectElement>) => {
                onChange(event);
            },
            [onChange]
        );

        const handleInvalid = useCallback(() => {
            setValidity(ValidationState.error);
        }, [setValidity]);

        const selectId = useInternalId(id);

        return (
            <LocalRoot theme={theme} className={classNames(classes.wrapper, className)}>
                {Prefix && (
                    <label className={classes.prefix} htmlFor={selectId}>
                        <Prefix />
                    </label>
                )}
                <div className={classes.iconWrapper}>
                    <select
                        {...nativeProps}
                        id={selectId}
                        multiple={multiple}
                        className={classes.select}
                        ref={inputRef}
                        disabled={disabled}
                        value={value}
                        defaultValue={defaultValue}
                        onChange={handleChange}
                        onFocus={onFocus}
                        onBlur={onBlur}
                        onKeyUp={onKeyUp}
                        onKeyDown={onKeyDown}
                        onInvalid={handleInvalid}
                        onInput={validateTextual}>
                        {children}
                    </select>
                    {!multiple && <IconExpand className={classes.icon} />}
                </div>
                {displayIcon && validity && <ValidationIcon className={classes.validation} />}
            </LocalRoot>
        );
    }
);

Select.displayName = 'Select';
