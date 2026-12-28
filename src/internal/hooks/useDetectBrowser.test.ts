import {afterEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {useDetectBrowser} from './useDetectBrowser.ts';

describe('useDetectBrowser', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('detects Chromium in Playwright Chromium', async () => {
        const {result} = await page.renderHook(() => useDetectBrowser());

        // CSS.supports(conditionText) wraps conditionText in parentheses internally,
        // so the intentionally omitted outer parens in the Chromium rule still evaluate to true.
        expect(result.current).toBe('Chromium');
    });

    test('returns Firefox when only the Firefox CSS.supports rule matches', async () => {
        vi.spyOn(CSS, 'supports').mockImplementation(
            condition => condition === '-moz-appearance:none'
        );

        const {result} = await page.renderHook(() => useDetectBrowser());
        expect(result.current).toBe('Firefox');
    });

    test('returns Safari when only the Safari CSS.supports rule matches', async () => {
        vi.spyOn(CSS, 'supports').mockImplementation(
            condition => condition === '-webkit-hyphens:none'
        );

        const {result} = await page.renderHook(() => useDetectBrowser());
        expect(result.current).toBe('Safari');
    });

    test('returns undefined when no CSS.supports rule matches', async () => {
        vi.spyOn(CSS, 'supports').mockReturnValue(false);

        const {result} = await page.renderHook(() => useDetectBrowser());
        expect(result.current).toBeUndefined();
    });
});
