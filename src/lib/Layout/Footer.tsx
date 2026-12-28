import {forwardRef} from 'react';
import type {ReactNode} from 'react';
import classNames from 'classnames';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';

import {Row} from './Row.tsx';
import classes from './Layout.module.css';

export type Props = DataAttributes &
    LibraryProps & {
        /**
         * Content rendered inside the page footer row
         * @see https://koval.support/docs/layout/page
         */
        children?: ReactNode;
    };

/**
 * @see https://koval.support/docs/layout/page
 */
export const Footer = forwardRef<HTMLDivElement, Props>(
    ({children, className, ...restProps}, ref) => {
        return (
            <Row {...restProps} ref={ref} className={classNames(classes.footer, className)}>
                {children}
            </Row>
        );
    }
);

Footer.displayName = 'Footer';
