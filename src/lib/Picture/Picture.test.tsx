import {createRef} from 'react';
import {afterEach, describe, expect, test} from 'vitest';
import {page} from 'vitest/browser';

import type {ImagePlaceholderOptions} from '@/internal/image-placeholder';
import {createImagePlaceholder} from '@/internal/image-placeholder';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';
import {render} from '@/internal/testUtils';

import {Picture} from './Picture.tsx';

const DEFAULT_VIEWPORT = {width: 1024, height: 768};

const createdBlobUrls: string[] = [];

const createPlaceholderBlobUrl = (
    width: number,
    height: number,
    options?: ImagePlaceholderOptions
): string => {
    const dataUrl = createImagePlaceholder(width, height, options);
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = /data:([^;]+);base64/.exec(header);
    const mimeType = mimeMatch?.[1] ?? 'image/webp';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    const blobUrl = URL.createObjectURL(new Blob([bytes], {type: mimeType}));
    createdBlobUrls.push(blobUrl);
    return blobUrl;
};

const waitForImageLoad = async (img: HTMLImageElement) => {
    await expect.poll(() => img.complete && img.naturalWidth > 0).toBe(true);
};

describe('Picture', () => {
    afterEach(async () => {
        for (const url of createdBlobUrls) {
            URL.revokeObjectURL(url);
        }
        createdBlobUrls.length = 0;
        await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
    });

    libraryAPITestCase(Picture, 'Picture', {
        defaultProps: {
            src: createImagePlaceholder(120, 80, {text: 'API'}),
            alt: 'Sample image',
        },
    });

    test('forwards ref to HTMLPictureElement', async () => {
        const ref = createRef<HTMLPictureElement>();
        const src = createImagePlaceholder(120, 80, {text: 'Ref'});
        await page.render(<Picture ref={ref} src={src} alt="Ref test" />);
        expect(ref.current).toBeInstanceOf(HTMLPictureElement);
    });

    test('renders single src image and clears loading skeleton once loaded', async () => {
        const src = createImagePlaceholder(300, 200, {text: 'Single'});
        const {container, getByRole} = await page.render(
            <Picture src={src} width={300} height={200} alt="Single image" loading="eager" />
        );

        const img = getByRole('img', {name: 'Single image'}).element() as HTMLImageElement;
        await expect.element(getByRole('img', {name: 'Single image'})).toHaveAttribute('src', src);
        await expect
            .element(getByRole('img', {name: 'Single image'}))
            .toHaveAttribute('width', '300');
        await expect
            .element(getByRole('img', {name: 'Single image'}))
            .toHaveAttribute('height', '200');
        await expect
            .element(getByRole('img', {name: 'Single image'}))
            .toHaveAttribute('loading', 'eager');

        await waitForImageLoad(img);
        await expect.poll(() => container.querySelector('[class*="skeleton"]')).toBeNull();
        expect(container.querySelector('picture')?.className).not.toContain('loading');
    });

    test('switches currentSrc across mediaCondition art-direction breakpoints', async () => {
        const mobileSrc = createImagePlaceholder(320, 440, {text: 'Mobile'});
        const tabletSrc = createImagePlaceholder(640, 400, {text: 'Tablet'});
        const desktopSrc = createImagePlaceholder(900, 360, {text: 'Desktop'});

        await page.viewport(375, 667);
        const {container, getByRole} = await page.render(
            <Picture
                src={desktopSrc}
                width={900}
                height={360}
                alt="Art direction"
                loading="eager"
                sources={[
                    {
                        src: mobileSrc,
                        mediaCondition: ' (max-width: 767px) ',
                        width: 320,
                        height: 440,
                    },
                    {
                        src: tabletSrc,
                        mediaCondition: '(max-width: 1199px)',
                        width: 640,
                        height: 400,
                    },
                ]}
            />
        );

        const sources = container.querySelectorAll('source');
        expect(sources).toHaveLength(2);
        expect(sources[0].getAttribute('media')).toBe('(max-width: 767px)');
        expect(sources[0].hasAttribute('sizes')).toBe(false);
        expect(sources[0].getAttribute('width')).toBe('320');
        expect(sources[0].getAttribute('height')).toBe('440');
        expect(sources[1].getAttribute('media')).toBe('(max-width: 1199px)');
        expect(sources[1].hasAttribute('sizes')).toBe(false);
        expect(sources[1].getAttribute('width')).toBe('640');
        expect(sources[1].getAttribute('height')).toBe('400');

        const img = getByRole('img', {name: 'Art direction'}).element() as HTMLImageElement;
        await expect.poll(() => img.currentSrc).toBe(mobileSrc);

        await page.viewport(800, 600);
        await expect.poll(() => img.currentSrc).toBe(tabletSrc);

        await page.viewport(1280, 800);
        await expect.poll(() => img.currentSrc).toBe(desktopSrc);
    });

    test('merges intrinsicWidth candidates and slotWidth into one source with sizes', async () => {
        const w240 = createPlaceholderBlobUrl(240, 160, {text: '240w'});
        const w600 = createPlaceholderBlobUrl(600, 400, {text: '600w'});
        const w1400 = createPlaceholderBlobUrl(1400, 933, {text: '1400w'});
        const fallback = createPlaceholderBlobUrl(600, 400, {text: 'Fallback'});
        const slotWidth = '(max-width: 767px) 120px, (max-width: 1199px) 400px, 960px';

        // Test viewports from smallest to largest because Chromium keeps higher-res srcset images cached
        await page.viewport(360, 600);
        const {container, getByRole, rerender} = await page.render(
            <Picture
                src={fallback}
                width={600}
                height={400}
                alt="Resolution switching"
                loading="eager"
                sources={[
                    {src: w240, intrinsicWidth: '240w', slotWidth},
                    {src: w600, intrinsicWidth: '600w', slotWidth},
                    {src: w1400, intrinsicWidth: '1400w', slotWidth},
                ]}
            />
        );

        let sources = container.querySelectorAll('source');
        expect(sources).toHaveLength(1);
        expect(sources[0].hasAttribute('media')).toBe(false);
        expect(sources[0].getAttribute('sizes')).toBe(slotWidth);
        expect(sources[0].getAttribute('srcset')).toBe(
            `${w240} 240w, ${w600} 600w, ${w1400} 1400w`
        );

        const img = getByRole('img', {name: 'Resolution switching'}).element() as HTMLImageElement;
        await expect.poll(() => img.currentSrc).toBe(w240);

        await page.viewport(900, 600);
        await expect.poll(() => img.currentSrc).toBe(w600);

        await page.viewport(1440, 800);
        await expect.poll(() => img.currentSrc).toBe(w1400);

        // Distinct slotWidth rules across grouped items join in order
        await rerender(
            <Picture
                src={fallback}
                width={600}
                height={400}
                alt="Resolution switching"
                loading="eager"
                sources={[
                    {src: w240, intrinsicWidth: '240w', slotWidth: '(max-width: 767px) 120px'},
                    {src: w600, intrinsicWidth: '600w', slotWidth: '400px'},
                ]}
            />
        );

        sources = container.querySelectorAll('source');
        expect(sources).toHaveLength(1);
        expect(sources[0].getAttribute('sizes')).toBe('(max-width: 767px) 120px, 400px');
    });

    test('combines mediaCondition, intrinsicWidth, and slotWidth per branch', async () => {
        const mobile240 = createPlaceholderBlobUrl(240, 336, {text: 'Mobile 240w'});
        const mobile600 = createPlaceholderBlobUrl(600, 840, {text: 'Mobile 600w'});
        const desktop600 = createPlaceholderBlobUrl(600, 300, {text: 'Desktop 600w'});
        const desktop1400 = createPlaceholderBlobUrl(1400, 700, {text: 'Desktop 1400w'});
        const fallback = createPlaceholderBlobUrl(800, 400, {text: 'Fallback'});

        await page.viewport(375, 667);
        const {container, getByRole} = await page.render(
            <Picture
                src={fallback}
                width={800}
                height={400}
                alt="Combined responsive"
                loading="eager"
                sources={[
                    {
                        src: mobile240,
                        mediaCondition: '(max-width: 767px)',
                        intrinsicWidth: '240w',
                        slotWidth: '(max-width: 480px) 120px, 500px',
                        width: 300,
                        height: 420,
                    },
                    {
                        src: mobile600,
                        mediaCondition: '(max-width: 767px)',
                        intrinsicWidth: '600w',
                        slotWidth: '(max-width: 480px) 120px, 500px',
                    },
                    {
                        src: desktop600,
                        mediaCondition: '(min-width: 768px)',
                        intrinsicWidth: '600w',
                        slotWidth: '(max-width: 1199px) 400px, 960px',
                        width: 800,
                        height: 400,
                    },
                    {
                        src: desktop1400,
                        mediaCondition: '(min-width: 768px)',
                        intrinsicWidth: '1400w',
                        slotWidth: '(max-width: 1199px) 400px, 960px',
                    },
                ]}
            />
        );

        const sources = container.querySelectorAll('source');
        expect(sources).toHaveLength(2);

        expect(sources[0].getAttribute('media')).toBe('(max-width: 767px)');
        expect(sources[0].getAttribute('sizes')).toBe('(max-width: 480px) 120px, 500px');
        expect(sources[0].getAttribute('srcset')).toBe(`${mobile240} 240w, ${mobile600} 600w`);
        expect(sources[0].getAttribute('width')).toBe('300');
        expect(sources[0].getAttribute('height')).toBe('420');

        expect(sources[1].getAttribute('media')).toBe('(min-width: 768px)');
        expect(sources[1].getAttribute('sizes')).toBe('(max-width: 1199px) 400px, 960px');
        expect(sources[1].getAttribute('srcset')).toBe(`${desktop600} 600w, ${desktop1400} 1400w`);
        expect(sources[1].getAttribute('width')).toBe('800');
        expect(sources[1].getAttribute('height')).toBe('400');

        const img = getByRole('img', {name: 'Combined responsive'}).element() as HTMLImageElement;
        await expect.poll(() => img.currentSrc).toBe(mobile240);

        await page.viewport(600, 667);
        await expect.poll(() => img.currentSrc).toBe(mobile600);

        await page.viewport(900, 700);
        await expect.poll(() => img.currentSrc).toBe(desktop600);

        await page.viewport(1440, 800);
        await expect.poll(() => img.currentSrc).toBe(desktop1400);
    });

    test('prepends fallback src as 1x for unconditioned density sources without duplicating explicit 1x', async () => {
        const img1x = createPlaceholderBlobUrl(160, 100, {text: '1x fallback'});
        const explicit1x = createPlaceholderBlobUrl(160, 100, {text: '1x explicit'});
        const img2x = createPlaceholderBlobUrl(320, 200, {text: '2x'});
        const img3x = createPlaceholderBlobUrl(480, 300, {text: '3x'});

        const {container, getByRole, rerender} = await page.render(
            <Picture
                src={img1x}
                width={160}
                height={100}
                alt="Density"
                loading="eager"
                sources={[
                    {src: img2x, density: '2x'},
                    {src: img3x, density: '3x'},
                ]}
            />
        );

        let sources = container.querySelectorAll('source');
        expect(sources).toHaveLength(1);
        expect(sources[0].hasAttribute('media')).toBe(false);
        expect(sources[0].hasAttribute('sizes')).toBe(false);
        expect(sources[0].getAttribute('srcset')).toBe(`${img1x} 1x, ${img2x} 2x, ${img3x} 3x`);

        const img = getByRole('img', {name: 'Density'}).element() as HTMLImageElement;
        if (window.devicePixelRatio === 1) {
            await expect.poll(() => img.currentSrc).toBe(img1x);
        } else if (window.devicePixelRatio === 2) {
            await expect.poll(() => img.currentSrc).toBe(img2x);
        }

        await rerender(
            <Picture
                src={img1x}
                width={160}
                height={100}
                alt="Density"
                loading="eager"
                sources={[
                    {src: explicit1x, density: '1x'},
                    {src: img2x, density: '2x'},
                ]}
            />
        );

        sources = container.querySelectorAll('source');
        expect(sources).toHaveLength(1);
        expect(sources[0].getAttribute('srcset')).toBe(`${explicit1x} 1x, ${img2x} 2x`);
    });

    test('places catch-all sources after conditioned sources so they do not shadow them', async () => {
        const catchAll2x = createImagePlaceholder(320, 200, {text: 'Catch-all 2x'});
        const mobileSrc = createImagePlaceholder(320, 400, {text: 'Mobile'});
        const fallback = createImagePlaceholder(600, 300, {text: 'Fallback'});

        await page.viewport(375, 667);
        const {container, getByRole} = await page.render(
            <Picture
                src={fallback}
                width={600}
                height={300}
                alt="Source order"
                loading="eager"
                sources={[
                    {src: catchAll2x, density: '2x'},
                    {src: mobileSrc, mediaCondition: '(max-width: 767px)'},
                ]}
            />
        );

        const sources = container.querySelectorAll('source');
        expect(sources).toHaveLength(2);
        expect(sources[0].getAttribute('media')).toBe('(max-width: 767px)');
        expect(sources[1].hasAttribute('media')).toBe(false);
        expect(sources[1].getAttribute('srcset')).toBe(`${fallback} 1x, ${catchAll2x} 2x`);

        const img = getByRole('img', {name: 'Source order'}).element() as HTMLImageElement;
        await expect.poll(() => img.currentSrc).toBe(mobileSrc);
    });

    test('supports MIME type switching without mediaCondition', async () => {
        const unsupportedUrl = createImagePlaceholder(200, 120, {
            text: 'Unsupported',
            mimeType: 'image/png',
        });
        const webpUrl = createImagePlaceholder(200, 120, {
            text: 'WebP',
            mimeType: 'image/webp',
        });
        const fallback = createImagePlaceholder(200, 120, {
            text: 'PNG fallback',
            mimeType: 'image/png',
        });

        const {container, getByRole} = await page.render(
            <Picture
                src={fallback}
                width={200}
                height={120}
                alt="Format switching"
                loading="eager"
                sources={[
                    {src: unsupportedUrl, type: 'image/x-unsupported'},
                    {src: webpUrl, type: 'image/webp'},
                ]}
            />
        );

        const sources = container.querySelectorAll('source');
        expect(sources).toHaveLength(2);
        expect(sources[0].hasAttribute('media')).toBe(false);
        expect(sources[0].getAttribute('type')).toBe('image/x-unsupported');
        expect(sources[1].hasAttribute('media')).toBe(false);
        expect(sources[1].getAttribute('type')).toBe('image/webp');

        const img = getByRole('img', {name: 'Format switching'}).element() as HTMLImageElement;
        await expect.poll(() => img.currentSrc).toBe(webpUrl);
    });

    test('displays loader background with 2px error border when image fails to load', async () => {
        const {container} = await page.render(
            <Picture
                src="data:image/png;base64,invalid"
                width={200}
                height={120}
                alt="Broken image"
                loading="eager"
            />
        );

        await expect
            .poll(() => container.querySelector('[class*="skeleton"][class*="error"]'))
            .not.toBeNull();
        const skeleton = container.querySelector(
            '[class*="skeleton"][class*="error"]'
        ) as HTMLElement;
        const rect = skeleton.getBoundingClientRect();
        expect(rect.width).toBe(200);
        expect(rect.height).toBe(120);
        expect(getComputedStyle(skeleton).borderTopWidth).toBe('2px');
        expect(getComputedStyle(skeleton).animationName).toBe('none');
        expect(container.querySelector('picture')?.className).toContain('loading');
    });

    test('error border does not change overall Picture width (with or without Provider, and in constrained containers)', async () => {
        const validSrc = createImagePlaceholder(200, 120, {text: 'Valid'});

        const {container: loadedContainer, getByRole} = await page.render(
            <Picture src={validSrc} width={200} height={120} alt="Loaded" loading="eager" />
        );
        const loadedImg = getByRole('img', {name: 'Loaded'}).element() as HTMLImageElement;
        await waitForImageLoad(loadedImg);
        const loadedWrapperWidth = (
            loadedContainer.querySelector('[class*="wrapper"]') as HTMLElement
        ).getBoundingClientRect().width;
        expect(loadedImg.getBoundingClientRect().width).toBe(200);

        const {container: errorContainer} = await page.render(
            <Picture
                src="data:image/png;base64,invalid"
                width={200}
                height={120}
                alt="Errored"
                loading="eager"
            />
        );
        await expect
            .poll(() => errorContainer.querySelector('[class*="skeleton"][class*="error"]'))
            .not.toBeNull();
        const errorWrapperWidth = (
            errorContainer.querySelector('[class*="wrapper"]') as HTMLElement
        ).getBoundingClientRect().width;
        const errorSkeleton = errorContainer.querySelector(
            '[class*="skeleton"][class*="error"]'
        ) as HTMLElement;
        expect(errorSkeleton.getBoundingClientRect().width).toBe(200);
        expect(errorWrapperWidth).toBe(loadedWrapperWidth);

        const {container: noProviderContainer} = await render(
            <Picture
                src="data:image/png;base64,invalid"
                width={200}
                height={120}
                alt="No provider"
                loading="eager"
            />,
            {withoutProvider: true}
        );
        await expect
            .poll(() => noProviderContainer.querySelector('[class*="skeleton"][class*="error"]'))
            .not.toBeNull();
        const noProviderSkeleton = noProviderContainer.querySelector(
            '[class*="skeleton"][class*="error"]'
        ) as HTMLElement;
        expect(noProviderSkeleton.getBoundingClientRect().width).toBe(200);
        expect(noProviderSkeleton.getBoundingClientRect().height).toBe(120);

        const {container: constrainedContainer} = await page.render(
            <div style={{width: '150px'}}>
                <Picture
                    src="data:image/png;base64,invalid"
                    width={200}
                    height={120}
                    alt="Constrained"
                    loading="eager"
                />
            </div>
        );
        await expect
            .poll(() => constrainedContainer.querySelector('[class*="skeleton"][class*="error"]'))
            .not.toBeNull();
        const constrainedSkeleton = constrainedContainer.querySelector(
            '[class*="skeleton"][class*="error"]'
        ) as HTMLElement;
        expect(constrainedSkeleton.getBoundingClientRect().width).toBe(150);
    });
});
