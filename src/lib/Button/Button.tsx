import type {
    FC,
    DetailedHTMLProps,
    ButtonHTMLAttributes,
    MouseEvent,
    HTMLAttributes,
    ReactNode,
} from 'react';
import {forwardRef} from 'react';
import classNames from 'classnames';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';

import classes from './Button.module.css';
import type {Variants, Sizes} from './Types.ts';

export type Props = DataAttributes &
    LibraryProps & {
        /** Button content, typically text label or icon */
        children?: ReactNode;
        /** Callback fired when the button is clicked */
        onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
        /**
         * Native HTML button type attribute
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button#type
         */
        type?: DetailedHTMLProps<
            ButtonHTMLAttributes<HTMLButtonElement>,
            HTMLButtonElement
        >['type'];
        /**
         * Disable button interactions
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button#disabled
         */
        disabled?: boolean;
        /** Visual style variant of the button */
        variant?: keyof typeof Variants;
        /** Size preset of the button */
        size?: keyof typeof Sizes;
        /**
         * Icon component rendered before the button content
         * @see https://koval.support/docs/icons
         */
        prefix?: FC<HTMLAttributes<HTMLOrSVGElement> & unknown>;
        /**
         * Icon component rendered after the button content
         * @see https://koval.support/docs/icons
         */
        suffix?: FC<HTMLAttributes<HTMLOrSVGElement> & unknown>;
    };

export const Button = forwardRef<HTMLButtonElement, Props>(
    (
        {
            children,
            onClick,
            type = 'button',
            disabled,
            variant = 'primary',
            className,
            prefix: Prefix,
            suffix: Suffix,
            size = 'medium',
            ...nativeProps
        },
        ref
    ) => {
        return (
            <button
                {...nativeProps}
                ref={ref}
                onClick={onClick}
                type={type}
                className={classNames(classes.button, classes[variant], classes[size], className)}
                disabled={disabled}>
                {Prefix && <Prefix className={classes.icon} />}
                <div className={classes.content}>{children}</div>
                {Suffix && <Suffix className={classes.icon} />}
            </button>
        );
    }
);

Button.displayName = 'Button';
