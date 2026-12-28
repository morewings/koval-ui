import type {ComponentType, ReactNode} from 'react';
import {
    render as baseRender,
    renderHook as baseRenderHook,
    type RenderHookOptions,
    type RenderOptions,
} from 'vitest-browser-react';

import {Provider} from '@/lib/Provider';
import type {PublicThemeType} from '@/lib/Theme';

export type KovalRenderOptions = RenderOptions & {
    theme?: PublicThemeType;
    withoutProvider?: boolean;
};

export type KovalRenderHookOptions<TProps> = RenderHookOptions<TProps> & {
    theme?: PublicThemeType;
    withoutProvider?: boolean;
};

const createKovalWrapper = (
    ExtraWrapper?: ComponentType<{children: ReactNode}>,
    theme?: PublicThemeType,
    withoutProvider?: boolean
) => {
    if (withoutProvider) {
        return ExtraWrapper;
    }

    const KovalTestWrapper = ({children}: {children: ReactNode}) => {
        const content = ExtraWrapper ? <ExtraWrapper>{children}</ExtraWrapper> : children;
        return <Provider theme={theme}>{content}</Provider>;
    };

    return KovalTestWrapper;
};

export const render = (ui: ReactNode, options: KovalRenderOptions = {}) => {
    const {wrapper, theme, withoutProvider, ...restOptions} = options;
    return baseRender(ui, {
        ...restOptions,
        wrapper: createKovalWrapper(wrapper, theme, withoutProvider),
    });
};

export const renderHook = <TProps, TResult>(
    renderCallback: (initialProps?: TProps) => TResult,
    options: KovalRenderHookOptions<TProps> = {}
) => {
    const {wrapper, theme, withoutProvider, ...restOptions} = options;
    return baseRenderHook(renderCallback, {
        ...restOptions,
        wrapper: createKovalWrapper(wrapper, theme, withoutProvider),
    });
};
