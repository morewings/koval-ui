import type {FC, ReactNode} from 'react';
import {useMemo} from 'react';
import {RootThemeProvider} from 'css-vars-hook';
import classNames from 'classnames';

import type {PublicThemeType} from '@/lib/Theme';
import {theme, themePodil} from '@/lib/Theme';
import {DialogProvider} from '@/lib/Dialog';
import {NotificationProvider} from '@/lib/Notification';
import {ToastProvider} from '@/lib/Toast';
import {DrawerProvider} from '@/lib/Drawer';
import {convertTheme} from '@/internal/utils/convertThemeVarName.ts';

import classes from './Provider.module.css';

export type Props = {
    /** Application content wrapped by the Koval UI provider */
    children?: ReactNode;
    /**
     * Provide an object with theme colors and sizes parameters
     * @see https://koval.support/docs/theme/available
     * @see https://koval.support/docs/theme/create-theme
     */
    theme?: PublicThemeType;
};

/**
 * @see https://koval.support/docs/theme/available
 */
export const Provider: FC<Props> = ({children, theme: themeProp = themePodil}) => {
    const normalizedTheme = useMemo(() => {
        return convertTheme({...theme, ...themeProp});
    }, [themeProp]);
    return (
        <RootThemeProvider
            theme={normalizedTheme}
            className={classNames('koval-provider', classes.provider)}>
            <DialogProvider>
                <NotificationProvider>
                    <ToastProvider>
                        <DrawerProvider>{children}</DrawerProvider>
                    </ToastProvider>
                </NotificationProvider>
            </DialogProvider>
        </RootThemeProvider>
    );
};
