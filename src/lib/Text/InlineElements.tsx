import type {ReactNode} from 'react';
import {forwardRef} from 'react';
import classNames from 'classnames';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';

import classes from './Text.module.css';

export type Props = DataAttributes &
    LibraryProps & {
        /**
         * Inline text or nested elements
         * @see https://koval.support/docs/typography/inline
         */
        children?: ReactNode;
    };

/**
 * @see https://koval.support/docs/typography/inline
 */
export const A = forwardRef<HTMLAnchorElement, Props & {href?: string}>(
    ({children, className, href = '#', ...nativeProps}, ref) => {
        return (
            <a
                {...nativeProps}
                href={href}
                className={classNames(classes.link, className)}
                ref={ref}>
                {children}
            </a>
        );
    }
);

A.displayName = 'A';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const B = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <b {...nativeProps} className={classNames(classes.bold, className)} ref={ref}>
            {children}
        </b>
    );
});

B.displayName = 'B';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Strong = forwardRef<HTMLElement, Props>(
    ({children, className, ...nativeProps}, ref) => {
        return (
            <strong {...nativeProps} className={classNames(classes.strong, className)} ref={ref}>
                {children}
            </strong>
        );
    }
);

Strong.displayName = 'Strong';

B.displayName = 'B';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const I = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <i {...nativeProps} className={classNames(classes.italic, className)} ref={ref}>
            {children}
        </i>
    );
});

I.displayName = 'I';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Em = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <em {...nativeProps} className={classNames(classes.emphasized, className)} ref={ref}>
            {children}
        </em>
    );
});

Em.displayName = 'Em';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Mark = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <mark {...nativeProps} className={classNames(classes.marked, className)} ref={ref}>
            {children}
        </mark>
    );
});

Mark.displayName = 'Mark';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Small = forwardRef<HTMLElement, Props>(
    ({children, className, ...nativeProps}, ref) => {
        return (
            <small {...nativeProps} className={classNames(classes.small, className)} ref={ref}>
                {children}
            </small>
        );
    }
);

Small.displayName = 'Small';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Del = forwardRef<HTMLModElement, Props>(
    ({children, className, ...nativeProps}, ref) => {
        return (
            <del {...nativeProps} className={classNames(classes.deleted, className)} ref={ref}>
                {children}
            </del>
        );
    }
);

Del.displayName = 'Del';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Ins = forwardRef<HTMLModElement, Props>(
    ({children, className, ...nativeProps}, ref) => {
        return (
            <ins {...nativeProps} className={classNames(classes.inserted, className)} ref={ref}>
                {children}
            </ins>
        );
    }
);

Ins.displayName = 'Ins';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Sub = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <sub {...nativeProps} className={classNames(classes.subscript, className)} ref={ref}>
            {children}
        </sub>
    );
});

Sub.displayName = 'Sub';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Sup = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <sup {...nativeProps} className={classNames(classes.superscript, className)} ref={ref}>
            {children}
        </sup>
    );
});

Sup.displayName = 'Sup';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Kbd = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <kbd {...nativeProps} className={classNames(classes.keyboard, className)} ref={ref}>
            {children}
        </kbd>
    );
});

Kbd.displayName = 'Kbd';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const Code = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <code {...nativeProps} className={classNames(classes.code, className)} ref={ref}>
            {children}
        </code>
    );
});

Code.displayName = 'Code';

/**
 * @see https://koval.support/docs/typography/inline
 */
export const S = forwardRef<HTMLElement, Props>(({children, className, ...nativeProps}, ref) => {
    return (
        <s {...nativeProps} className={classNames(classes.strikeThrough, className)} ref={ref}>
            {children}
        </s>
    );
});

S.displayName = 'S';
