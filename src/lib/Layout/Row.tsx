import {forwardRef} from 'react';
import type {ReactNode, ElementType} from 'react';
import {useLocalTheme} from 'css-vars-hook';
import classNames from 'classnames';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';
import {useLinkRefs} from '@/internal/hooks/useLinkRefs.ts';

import classes from './Layout.module.css';

type RowProps = DataAttributes &
    LibraryProps & {
        /**
         * Select an HTML element to render as a container
         * @see https://koval.support/docs/layout/grid
         */
        as?: ElementType;
        /** Columns rendered inside the grid row */
        children: ReactNode;
    };

/**
 * @see https://koval.support/docs/layout/grid
 */
export const Row = forwardRef<HTMLElement, RowProps>(
    ({className, children, as = 'div', ...nativeProps}, ref) => {
        const {LocalRoot, ref: internalRef} = useLocalTheme();
        useLinkRefs(ref, internalRef);
        return (
            <LocalRoot {...nativeProps} as={as} className={classNames(classes.row, className)}>
                {children}
            </LocalRoot>
        );
    }
);

Row.displayName = 'Row';
