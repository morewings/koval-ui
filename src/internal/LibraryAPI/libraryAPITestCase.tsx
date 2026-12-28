import type {ComponentType, ReactNode} from 'react';
import {createRef} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import type {DataAttributes, LibraryProps} from './LibraryTypes.tsx';

export type LibraryAPITestOptions<TProps> = {
    defaultProps?: Partial<TProps>;
    wrapper?: ComponentType<{children: ReactNode}>;
    skipRef?: boolean;
};

/**
 * Shared browser-mode contract test suite verifying Koval UI's standard
 * `LibraryProps & DataAttributes` and `forwardRef` behavior.
 */
export const libraryAPITestCase = <TProps extends DataAttributes & LibraryProps>(
    Component: ComponentType<TProps>,
    name: string,
    options: LibraryAPITestOptions<NoInfer<TProps>> = {}
) => {
    const {defaultProps = {} as Partial<TProps>, wrapper, skipRef = false} = options;
    const TargetComponent = Component as ComponentType<Record<string, unknown>>;

    describe(`${name} - Library API`, () => {
        test('forwards data-* and aria-* attributes', async () => {
            const {getByTestId} = await page.render(
                <TargetComponent
                    {...defaultProps}
                    data-testid="koval-api-target"
                    data-custom="custom-val"
                    aria-label="koval-aria-label"
                />,
                {wrapper}
            );
            const target = getByTestId('koval-api-target');
            await expect.element(target).toHaveAttribute('data-custom', 'custom-val');
            await expect.element(target).toHaveAttribute('aria-label', 'koval-aria-label');
        });

        test('forwards id and role props', async () => {
            const customId = defaultProps.id ?? 'koval-custom-id';
            const {getByTestId} = await page.render(
                <TargetComponent
                    {...defaultProps}
                    id={customId}
                    role="region"
                    data-testid="koval-api-props"
                />,
                {wrapper}
            );
            const target = getByTestId('koval-api-props');
            await expect.element(target).toHaveAttribute('id', customId);
            await expect.element(target).toHaveAttribute('role', 'region');
        });

        test('applies custom className', async () => {
            const {container} = await page.render(
                <TargetComponent
                    {...defaultProps}
                    className="koval-custom-class"
                    data-testid="koval-api-class"
                />,
                {wrapper}
            );
            expect(container.ownerDocument.querySelector('.koval-custom-class')).not.toBeNull();
        });

        if (!skipRef) {
            test('forwards callback and object refs to a DOM Element', async () => {
                const callbackRef = vi.fn();
                const objectRef = createRef<HTMLElement>();

                await page.render(<TargetComponent {...defaultProps} ref={callbackRef} />, {
                    wrapper,
                });
                expect(callbackRef).toHaveBeenCalledWith(expect.any(Element));

                await page.render(<TargetComponent {...defaultProps} ref={objectRef} />, {
                    wrapper,
                });
                expect(objectRef.current).toBeInstanceOf(Element);
            });
        }
    });
};
