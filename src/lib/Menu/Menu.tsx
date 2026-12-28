import type {ReactNode} from 'react';
import {useCallback, forwardRef, Fragment, useState, useEffect} from 'react';
import classNames from 'classnames';
import type {Placement} from '@floating-ui/react-dom';
import {useFloating, autoUpdate, size, offset, autoPlacement} from '@floating-ui/react-dom';
import {useRootTheme, useLocalTheme} from 'css-vars-hook';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';
import {Portal} from '@/internal/Portal';
import {useDismiss} from '@/internal/hooks/useDismiss.ts';
import {useFocusTrap} from '@/internal/hooks/useFocusTrap.ts';
import {useInternalRef} from '@/internal/hooks/useInternalRef.ts';

import classes from './Menu.module.css';
import {Variants} from './Variants.ts';

export type Props = DataAttributes &
    LibraryProps & {
        /** Reference element that anchors the floating menu */
        children: ReactNode;
        /**
         * Control visibility of the Menu
         * @see https://koval.support/docs/floating/menu
         */
        isOpen?: boolean;
        /**
         * Provide Menu content
         * @example
         * <Menu content={<div>Foo<div>} //... />
         */
        content: ReactNode;
        /** Set class name of reference component wrapper */
        referenceClassName?: string;
        /** Provide callback for open/close events */
        onToggle?: (openState: boolean) => void;
        /** Focus on the first element when open and trap focus */
        trapFocus?: boolean;
        /** Align Menu width with a reference element */
        alignWidth?: boolean;
        /** Set design of Menu */
        variant?: keyof typeof Variants;
        /**
         * Define which relative positions Menu can be placed in
         */
        allowedPlacements?: Placement[];
    };

const allowedPlacementsDefault: Placement[] = [
    'bottom',
    'left',
    'right',
    'top',
    'bottom-end',
    'bottom-start',
    'left-start',
    'left-end',
    'right-start',
    'right-end',
    'top-start',
    'top-end',
];

/**
 * @see https://koval.support/docs/floating/menu
 */
export const Menu = forwardRef<HTMLDivElement, Props>(
    (
        {
            children,
            className,
            isOpen: openProp = false,
            content,
            referenceClassName,
            onToggle = () => {},
            trapFocus = true,
            alignWidth = true,
            variant = Variants.plain,
            allowedPlacements = allowedPlacementsDefault,
            ...nativeProps
        },
        ref
    ) => {
        const menuRef = useInternalRef(ref);
        const [isOpen, setOpen] = useState(openProp);
        useEffect(() => {
            setOpen(openProp);
        }, [openProp, setOpen]);
        useEffect(() => {
            onToggle(isOpen);
        }, [isOpen, onToggle]);
        const {refs, floatingStyles} = useFloating<HTMLDivElement>({
            strategy: 'fixed',
            whileElementsMounted: autoUpdate,
            middleware: [
                alignWidth &&
                    size({
                        apply({rects, elements}) {
                            Object.assign(elements.floating.style, {
                                width: `${rects.reference.width}px`,
                            });
                        },
                    }),
                offset(18),
                autoPlacement({allowedPlacements}),
            ],
        });
        const {LocalRoot} = useLocalTheme();
        const {getTheme} = useRootTheme();

        const handleDismiss = useCallback(() => {
            setOpen(false);
        }, [setOpen]);

        useDismiss(handleDismiss, menuRef, isOpen);
        useFocusTrap(refs.floating.current, isOpen, trapFocus);

        return (
            <Fragment>
                <div
                    ref={refs.setReference}
                    className={classNames(classes.reference, referenceClassName)}>
                    {children}
                </div>
                {isOpen && (
                    <Portal>
                        <div
                            ref={refs.setFloating}
                            style={floatingStyles}
                            className={classes.floating}>
                            <LocalRoot className={classes.provider} theme={getTheme()}>
                                <div
                                    {...nativeProps}
                                    ref={menuRef}
                                    className={classNames(
                                        classes.menu,
                                        {
                                            [classes.bordered]: variant === Variants.bordered,
                                            [classes.plain]: variant === Variants.plain,
                                        },
                                        className
                                    )}>
                                    {content}
                                </div>
                            </LocalRoot>
                        </div>
                    </Portal>
                )}
            </Fragment>
        );
    }
);

Menu.displayName = 'Menu';
