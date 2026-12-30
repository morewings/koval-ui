import {createRef} from 'react';
import {afterEach, describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {Video} from './Video.tsx';

// Compile-time assertions enforcing mutually exclusive `src` vs `sources`
const _assertVideoSourceExclusivity = () => (
    <>
        <Video src="/clip.webm" />
        <Video sources={[{src: '/clip.webm', type: 'video/webm'}]} />
        {/* @ts-expect-error src and sources are mutually exclusive */}
        <Video src="/a.webm" sources={[{src: '/b.mp4'}]} />
        {/* @ts-expect-error either src or sources is required */}
        <Video />
    </>
);
void _assertVideoSourceExclusivity;

describe('Video', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    libraryAPITestCase(Video, 'Video', {
        defaultProps: {
            src: '/dub.webm',
            preload: 'none',
        },
    });

    test('forwards ref to HTMLVideoElement', async () => {
        const ref = createRef<HTMLVideoElement>();
        await page.render(<Video ref={ref} src="/dub.webm" preload="none" />);
        expect(ref.current).toBeInstanceOf(HTMLVideoElement);
    });

    test('renders single src mode without source elements and derives fallback filename on play', async () => {
        const {container} = await page.render(
            <Video src="/media/sample-clip.webm" preload="none" />
        );
        const video = container.querySelector('video')!;

        expect(video.getAttribute('src')).toBe('/media/sample-clip.webm');
        expect(container.querySelectorAll('source')).toHaveLength(0);

        video.dispatchEvent(new Event('play'));
        await expect
            .poll(() => container.querySelector('[class*="title"]')?.textContent)
            .toBe('sample-clip.webm');
        const downloadLink = container.querySelector('a[download]');
        expect(downloadLink?.getAttribute('href')).toBe('/media/sample-clip.webm');
        expect(downloadLink?.getAttribute('download')).toBe('sample-clip.webm');
    });

    test('renders sources mode without video src attribute and normalizes type and media', async () => {
        const {container} = await page.render(
            <Video
                preload="none"
                sources={[
                    {
                        src: '/media/clip.webm',
                        type: '  video/webm  ',
                        mediaCondition: '  (min-width: 800px)  ',
                    },
                    {
                        src: '/media/clip.mp4',
                        type: 'video/mp4',
                        mediaCondition: '   ',
                    },
                ]}
            />
        );
        const video = container.querySelector('video')!;
        const sources = container.querySelectorAll('source');

        expect(video.hasAttribute('src')).toBe(false);
        expect(sources).toHaveLength(2);
        expect(sources[0].getAttribute('src')).toBe('/media/clip.webm');
        expect(sources[0].getAttribute('type')).toBe('video/webm');
        expect(sources[0].getAttribute('media')).toBe('(min-width: 800px)');
        expect(sources[1].getAttribute('src')).toBe('/media/clip.mp4');
        expect(sources[1].getAttribute('type')).toBe('video/mp4');
        expect(sources[1].hasAttribute('media')).toBe(false);
    });

    test('does not call load() on initial mount and calls load() when sources change', async () => {
        const loadSpy = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});

        const {container, rerender} = await page.render(
            <Video src="/media/first.webm" preload="none" />
        );
        expect(loadSpy).not.toHaveBeenCalled();

        await rerender(
            <Video preload="none" sources={[{src: '/media/second.webm', type: 'video/webm'}]} />
        );
        expect(loadSpy).toHaveBeenCalledTimes(1);
        const video = container.querySelector('video')!;
        expect(video.hasAttribute('src')).toBe(false);
        expect(container.querySelectorAll('source')).toHaveLength(1);
        expect(container.querySelector('source')?.getAttribute('src')).toBe('/media/second.webm');

        await rerender(
            <Video preload="none" sources={[{src: '/media/third.mp4', type: 'video/mp4'}]} />
        );
        expect(loadSpy).toHaveBeenCalledTimes(2);
        expect(container.querySelector('source')?.getAttribute('src')).toBe('/media/third.mp4');
    });
});
