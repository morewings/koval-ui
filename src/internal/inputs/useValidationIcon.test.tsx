import type {FC} from 'react';
import {createElement} from 'react';
import {describe, expect, test} from 'vitest';
import {page} from 'vitest/browser';

import iconClasses from '@/internal/Icons/Icon.module.css';

import {ValidationState} from './ValidationProps.ts';
import {useValidationIcon} from './useValidationIcon.tsx';

type HarnessProps = {
    validity: keyof typeof ValidationState;
};

const ValidationIconHarness: FC<HarnessProps> = ({validity}) => {
    const ValidationIcon = useValidationIcon(validity);
    return createElement(ValidationIcon);
};

describe('useValidationIcon', () => {
    test('renders error icon for ValidationState.error', async () => {
        const {container} = await page.render(
            <ValidationIconHarness validity={ValidationState.error} />
        );
        const svg = container.querySelector('svg');
        expect(svg).not.toBeNull();
        expect(svg?.classList.contains(iconClasses.error)).toBe(true);
    });

    test('renders valid icon for ValidationState.valid', async () => {
        const {container} = await page.render(
            <ValidationIconHarness validity={ValidationState.valid} />
        );
        const svg = container.querySelector('svg');
        expect(svg).not.toBeNull();
        expect(svg?.classList.contains(iconClasses.valid)).toBe(true);
    });

    test('renders loading icon for ValidationState.inProgress', async () => {
        const {container} = await page.render(
            <ValidationIconHarness validity={ValidationState.inProgress} />
        );
        const svg = container.querySelector('svg');
        expect(svg).not.toBeNull();
        expect(svg?.classList.contains(iconClasses.loading)).toBe(true);
    });

    test('renders no icon for ValidationState.pristine', async () => {
        const {container} = await page.render(
            <ValidationIconHarness validity={ValidationState.pristine} />
        );
        expect(container.querySelector('svg')).toBeNull();
    });
});
