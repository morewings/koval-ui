import {createRef} from 'react';
import {afterEach, beforeEach, describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';
import {
    TOUCH_DEVICE_MEDIA_QUERY,
    resetMediaVolumeWritableCache,
} from '@/internal/MediaEmbeds/useCanAdjustVolume.ts';

import {Audio} from './Audio.tsx';

// Compile-time assertions enforcing mutually exclusive `src` vs `sources`
const _assertAudioSourceExclusivity = () => (
    <>
        <Audio src="/track.mp3" />
        <Audio sources={[{src: '/track.ogg', type: 'audio/ogg'}]} />
        {/* @ts-expect-error src and sources are mutually exclusive */}
        <Audio src="/a.mp3" sources={[{src: '/b.ogg'}]} />
        {/* @ts-expect-error either src or sources is required */}
        <Audio />
    </>
);
void _assertAudioSourceExclusivity;

describe('Audio', () => {
    beforeEach(() => {
        resetMediaVolumeWritableCache();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        resetMediaVolumeWritableCache();
    });

    libraryAPITestCase(Audio, 'Audio', {
        defaultProps: {
            src: '/sample.mp3',
        },
    });

    test('forwards ref to HTMLAudioElement', async () => {
        const ref = createRef<HTMLAudioElement>();
        await page.render(<Audio ref={ref} src="/sample.mp3" />);
        expect(ref.current).toBeInstanceOf(HTMLAudioElement);
    });

    test('renders single src mode with initial derived filename and no url(undefined) background', async () => {
        const {container} = await page.render(<Audio src="/audio/track-one.mp3" />);
        const audio = container.querySelector('audio')!;
        const wrapper = container.firstElementChild as HTMLElement;
        const downloadLink = container.querySelector('a[download]');

        expect(audio.getAttribute('src')).toBe('/audio/track-one.mp3');
        expect(container.querySelectorAll('source')).toHaveLength(0);
        expect(container.querySelector('[class*="text"]')?.textContent).toBe('track-one.mp3');
        expect(downloadLink?.getAttribute('href')).toBe('/audio/track-one.mp3');
        expect(downloadLink?.getAttribute('download')).toBe('track-one.mp3');
        expect(wrapper.getAttribute('style') ?? '').not.toContain('url(undefined)');
    });

    test('renders sources mode without audio src attribute and keeps children inside audio', async () => {
        const {container} = await page.render(
            <Audio
                sources={[
                    {
                        src: '/audio/track.ogg',
                        type: '  audio/ogg  ',
                        mediaCondition: '  (min-width: 600px)  ',
                    },
                    {
                        src: '/audio/track.mp3',
                        type: 'audio/mpeg',
                        mediaCondition: '   ',
                    },
                ]}>
                <p>Fallback audio text</p>
            </Audio>
        );
        const audio = container.querySelector('audio')!;
        const sources = audio.querySelectorAll('source');

        expect(audio.hasAttribute('src')).toBe(false);
        expect(sources).toHaveLength(2);
        expect(sources[0].getAttribute('src')).toBe('/audio/track.ogg');
        expect(sources[0].getAttribute('type')).toBe('audio/ogg');
        expect(sources[0].getAttribute('media')).toBe('(min-width: 600px)');
        expect(sources[1].getAttribute('src')).toBe('/audio/track.mp3');
        expect(sources[1].getAttribute('type')).toBe('audio/mpeg');
        expect(sources[1].hasAttribute('media')).toBe(false);
        expect(audio.querySelector('p')?.textContent).toBe('Fallback audio text');
        expect(container.querySelector('[class*="text"]')?.textContent).toBe('track.ogg');
    });

    test('calls load() only when sources change and updates derived filename', async () => {
        const loadSpy = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});

        const {container, rerender} = await page.render(<Audio src="/audio/first.mp3" />);
        expect(loadSpy).not.toHaveBeenCalled();
        expect(container.querySelector('[class*="text"]')?.textContent).toBe('first.mp3');

        await rerender(<Audio sources={[{src: '/audio/second.ogg', type: 'audio/ogg'}]} />);
        expect(loadSpy).toHaveBeenCalledTimes(1);
        expect(container.querySelector('audio')?.hasAttribute('src')).toBe(false);
        expect(container.querySelector('source')?.getAttribute('src')).toBe('/audio/second.ogg');
        expect(container.querySelector('[class*="text"]')?.textContent).toBe('second.ogg');
    });

    test('renders volume slider and mute button on narrow desktop viewports', async () => {
        await page.viewport(360, 640);
        const {container} = await page.render(<Audio src="/audio/track.mp3" />);
        const volumeInput = container.querySelector('input[name="volume"]');
        const muteButton = container.querySelector('[class*="muted-button"]');

        expect(volumeInput).not.toBeNull();
        expect(muteButton).not.toBeNull();
        await expect.element(volumeInput as HTMLElement).toBeVisible();
        await expect.element(muteButton as HTMLElement).toBeVisible();
    });

    test('omits volume slider but keeps mute toggle on touch-primary devices', async () => {
        const originalMatchMedia = window.matchMedia.bind(window);
        vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
            if (query === TOUCH_DEVICE_MEDIA_QUERY) {
                return {
                    matches: true,
                    media: query,
                    addEventListener: () => {},
                    removeEventListener: () => {},
                } as unknown as MediaQueryList;
            }
            return originalMatchMedia(query);
        });

        const {container} = await page.render(<Audio src="/audio/track.mp3" />);
        const audio = container.querySelector('audio')!;
        const muteButton = container.querySelector('[class*="muted-button"]') as HTMLButtonElement;

        expect(container.querySelector('input[name="volume"]')).toBeNull();
        expect(muteButton).not.toBeNull();
        expect(audio.muted).toBe(false);

        await userEvent.click(muteButton);
        expect(audio.muted).toBe(true);
    });

    test('omits volume slider but keeps mute toggle when media volume is read-only', async () => {
        const originalCreateElement = document.createElement.bind(document);
        vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
            const element = originalCreateElement(tagName);
            if (tagName === 'audio') {
                Object.defineProperty(element, 'volume', {
                    get: () => 1,
                    set: () => {},
                    configurable: true,
                });
            }
            return element;
        }) as typeof document.createElement);

        const {container} = await page.render(<Audio src="/audio/track.mp3" />);
        const muteButton = container.querySelector('[class*="muted-button"]');

        expect(container.querySelector('input[name="volume"]')).toBeNull();
        expect(muteButton).not.toBeNull();
    });
});
