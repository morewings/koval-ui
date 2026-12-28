import {useLayoutEffect} from 'react';
import {describe, expect, test} from 'vitest';
import {page} from 'vitest/browser';

import {useSafeLayoutEffect} from './useSafeLayoutEffect.ts';

describe('useSafeLayoutEffect', () => {
    test('equals useLayoutEffect in a browser environment', () => {
        expect(useSafeLayoutEffect).toBe(useLayoutEffect);
    });

    test('runs synchronously before browser effects settle', async () => {
        const order: string[] = [];

        await page.renderHook(() => {
            useSafeLayoutEffect(() => {
                order.push('layout');
                return () => {
                    order.push('cleanup');
                };
            }, []);
            order.push('render');
        });

        expect(order).toEqual(['render', 'layout']);
    });
});
