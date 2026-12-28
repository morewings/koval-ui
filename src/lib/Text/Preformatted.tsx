import {forwardRef, type HTMLAttributes, type ReactNode} from 'react';
import classNames from 'classnames';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';

import classes from './Text.module.css';

export type Props = DataAttributes &
    LibraryProps & {
        /**
         * Preformatted text content
         * @see https://koval.support/docs/typography/components
         */
        children?: ReactNode;
        /**
         * Native HTML `contenteditable` attribute
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/contenteditable
         */
        contentEditable?: HTMLAttributes<HTMLPreElement>['contentEditable'];
    };

/**
 * @see https://koval.support/docs/typography/components
 */
export const Pre = forwardRef<HTMLPreElement, Props>(
    ({children, className, ...nativeProps}, ref) => {
        return (
            <pre {...nativeProps} className={classNames(classes.preformatted, className)} ref={ref}>
                {children}
            </pre>
        );
    }
);

Pre.displayName = 'Pre';
