import {afterEach, beforeEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {
    TOUCH_DEVICE_MEDIA_QUERY,
    isMediaVolumeWritable,
    resetMediaVolumeWritableCache,
    useCanAdjustVolume,
} from './useCanAdjustVolume.ts';

const mockTouchMediaQuery = (initialMatches: boolean) => {
    let matches = initialMatches;
    const listeners = new Set<() => void>();
    const originalMatchMedia = window.matchMedia.bind(window);

    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
        if (query === TOUCH_DEVICE_MEDIA_QUERY) {
            return {
                get matches() {
                    return matches;
                },
                media: query,
                addEventListener: (_event: string, listener: EventListener) => {
                    listeners.add(listener as () => void);
                },
                removeEventListener: (_event: string, listener: EventListener) => {
                    listeners.delete(listener as () => void);
                },
            } as unknown as MediaQueryList;
        }
        return originalMatchMedia(query);
    });

    return {
        setMatches: (next: boolean) => {
            matches = next;
            listeners.forEach(listener => listener());
        },
    };
};

describe('useCanAdjustVolume', () => {
    beforeEach(() => {
        resetMediaVolumeWritableCache();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        resetMediaVolumeWritableCache();
    });

    test('returns true on desktop with writable volume and reacts to touch media query changes', async () => {
        const touchMedia = mockTouchMediaQuery(false);

        const {result} = await page.renderHook(() => useCanAdjustVolume());
        expect(result.current).toBe(true);

        touchMedia.setMatches(true);
        await expect.poll(() => result.current).toBe(false);

        touchMedia.setMatches(false);
        await expect.poll(() => result.current).toBe(true);
    });

    test('returns false when HTMLMediaElement.volume is read-only (e.g. iOS/iPadOS)', async () => {
        mockTouchMediaQuery(false);
        const originalCreateElement = document.createElement.bind(document);
        vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
            if (tagName === 'audio') {
                return {
                    get volume() {
                        return 1;
                    },
                    set volume(_value: number) {
                        // Read-only on iOS / iPadOS Safari
                    },
                } as unknown as HTMLAudioElement;
            }
            return originalCreateElement(tagName);
        }) as typeof document.createElement);

        const {result} = await page.renderHook(() => useCanAdjustVolume());
        expect(result.current).toBe(false);
    });

    test('returns false when setting volume throws an error', () => {
        const originalCreateElement = document.createElement.bind(document);
        vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
            if (tagName === 'audio') {
                return {
                    get volume() {
                        return 1;
                    },
                    set volume(_value: number) {
                        throw new Error('Volume is read-only');
                    },
                } as unknown as HTMLAudioElement;
            }
            return originalCreateElement(tagName);
        }) as typeof document.createElement);

        expect(isMediaVolumeWritable()).toBe(false);
    });

    test('caches media volume writability probe until cache is reset', () => {
        const createElementSpy = vi.spyOn(document, 'createElement');

        expect(isMediaVolumeWritable()).toBe(true);
        expect(isMediaVolumeWritable()).toBe(true);

        const audioCalls = createElementSpy.mock.calls.filter(([tag]) => tag === 'audio');
        expect(audioCalls).toHaveLength(1);

        resetMediaVolumeWritableCache();
        expect(isMediaVolumeWritable()).toBe(true);

        const audioCallsAfterReset = createElementSpy.mock.calls.filter(([tag]) => tag === 'audio');
        expect(audioCallsAfterReset).toHaveLength(2);
    });
});
