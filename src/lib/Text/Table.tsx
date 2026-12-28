import type {MutableRefObject, ReactNode} from 'react';
import {forwardRef} from 'react';
import classNames from 'classnames';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';

import classes from './Text.module.css';

export type Props = DataAttributes &
    LibraryProps & {
        /**
         * Table sections (`<thead>`, `<tbody>`, `<tfoot>`, etc.)
         * @see https://koval.support/docs/typography/components
         */
        children: ReactNode;
        /** Optional ref attached to the outer scrollable wrapper element */
        wrapperRef?: MutableRefObject<HTMLDivElement | null>;
        /** Additional CSS class name applied to the outer wrapper element */
        wrapperClassName?: string;
    };

/**
 * @see https://koval.support/docs/typography/components
 */
export const Table = forwardRef<HTMLTableElement, Props>(
    ({children, className, wrapperRef, wrapperClassName, ...nativeProps}, ref) => {
        return (
            <div ref={wrapperRef} className={classNames(classes.tableWrapper, wrapperClassName)}>
                <table {...nativeProps} className={classNames(classes.table, className)} ref={ref}>
                    {children}
                </table>
            </div>
        );
    }
);

Table.displayName = 'Table';
