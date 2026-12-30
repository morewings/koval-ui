import {useEffect, useMemo} from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';
import {expect, waitFor} from 'storybook/test';

import type {ImagePlaceholderOptions} from '@/internal/image-placeholder';
import {createImagePlaceholder} from '@/internal/image-placeholder';
import {theme} from '@/lib/Theme';

import type {Props} from './Picture.tsx';
import {Picture} from './Picture.tsx';

// Convert data: URLs to blob: URLs so Chromium's srcset selector does not take its
// ProtocolIsData() shortcut and always pick the highest-density candidate.
const createPlaceholderBlobUrl = (
    width: number,
    height: number,
    options?: ImagePlaceholderOptions
): string => {
    const dataUrl = createImagePlaceholder(width, height, options);
    if (!dataUrl || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        return dataUrl;
    }
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = /data:([^;]+);base64/.exec(header);
    const mimeType = mimeMatch?.[1] ?? 'image/webp';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return URL.createObjectURL(new Blob([bytes], {type: mimeType}));
};

const meta = {
    title: 'Embeds & IFrame/Picture',
    component: Picture,
    parameters: {
        layout: 'centered',
    },
    args: {},
    argTypes: {
        id: {
            table: {
                disable: true,
            },
        },
        role: {
            table: {
                disable: true,
            },
        },
        className: {
            table: {
                disable: true,
            },
        },
        src: {
            table: {
                disable: true,
            },
        },
    },
} as Meta<typeof Picture>;

export default meta;
type Story = StoryObj<Props>;

export const Primary: Story = {
    name: 'Demo basic',
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createImagePlaceholder(300, 333, {
            bg: theme.colorDo,
            text: 'Landscape / Default (300×333)',
        }),
        width: 300,
        height: 333,
        alt: 'Image description',
        sources: [
            {
                src: createImagePlaceholder(600, 666, {
                    bg: theme.colorMi,
                    text: 'Portrait (600×666)',
                }),
                mediaCondition: '(orientation: portrait)',
            },
        ],
    },
};

export const ArtDirection: Story = {
    name: 'Art direction (mediaCondition)',
    parameters: {
        layout: 'fullscreen',
    },
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createImagePlaceholder(900, 360, {
            bg: theme.colorDo,
            text: 'Desktop fallback src (900×360)',
        }),
        width: 900,
        height: 360,
        alt: 'Art direction example across viewport breakpoints',
        sources: [
            {
                src: createImagePlaceholder(320, 440, {
                    bg: theme.colorRe,
                    text: 'Mobile ≤767px (320×440)',
                }),
                mediaCondition: '(max-width: 767px)',
                width: 320,
                height: 440,
            },
            {
                src: createImagePlaceholder(640, 400, {
                    bg: theme.colorMi,
                    text: 'Tablet 768–1199px (640×400)',
                }),
                mediaCondition: '(max-width: 1199px)',
                width: 640,
                height: 400,
            },
        ],
    },
    play: async ({canvasElement, args}) => {
        const sources = canvasElement.querySelectorAll('source');
        expect(sources).toHaveLength(2);
        expect(sources[0].getAttribute('media')).toBe('(max-width: 767px)');
        expect(sources[0].hasAttribute('sizes')).toBe(false);
        expect(sources[0].getAttribute('srcset')).toBe(`${args.sources?.[0].src} 1x`);
        expect(sources[1].getAttribute('media')).toBe('(max-width: 1199px)');
        expect(sources[1].hasAttribute('sizes')).toBe(false);
        expect(sources[1].getAttribute('srcset')).toBe(`${args.sources?.[1].src} 1x`);
    },
};

const SLOT_WIDTH = '(max-width: 767px) 120px, (max-width: 1199px) 400px, 960px';

export const SlotWidthResolution: Story = {
    name: 'Resolution switching (intrinsicWidth & slotWidth)',
    parameters: {
        layout: 'fullscreen',
    },
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createPlaceholderBlobUrl(600, 400, {
            bg: theme.colorDo,
            text: 'Fallback src (600×400)',
        }),
        alt: 'Resolution switching using intrinsicWidth and slotWidth',
        sources: [
            {
                src: createPlaceholderBlobUrl(240, 160, {
                    bg: theme.colorRe,
                    text: '240w (slot 120px)',
                }),
                intrinsicWidth: '240w',
                slotWidth: SLOT_WIDTH,
            },
            {
                src: createPlaceholderBlobUrl(600, 400, {
                    bg: theme.colorMi,
                    text: '600w (slot 400px)',
                }),
                intrinsicWidth: '600w',
                slotWidth: SLOT_WIDTH,
            },
            {
                src: createPlaceholderBlobUrl(1400, 933, {
                    bg: theme.colorSol,
                    text: '1400w (slot 960px)',
                }),
                intrinsicWidth: '1400w',
                slotWidth: SLOT_WIDTH,
            },
        ],
    },
    play: async ({canvasElement, args}) => {
        const sources = canvasElement.querySelectorAll('source');
        expect(sources).toHaveLength(1);
        expect(sources[0].hasAttribute('media')).toBe(false);
        expect(sources[0].getAttribute('sizes')).toBe(SLOT_WIDTH);
        expect(sources[0].getAttribute('srcset')).toBe(
            `${args.sources?.[0].src} 240w, ${args.sources?.[1].src} 600w, ${args.sources?.[2].src} 1400w`
        );
    },
};

export const ArtDirectionWithSlotWidth: Story = {
    name: 'Art direction + slot width',
    parameters: {
        layout: 'fullscreen',
    },
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createPlaceholderBlobUrl(800, 400, {
            bg: theme.colorDo,
            text: 'Fallback src (800×400)',
        }),
        width: 800,
        height: 400,
        alt: 'Art direction combined with slotWidth resolution switching',
        sources: [
            {
                src: createPlaceholderBlobUrl(240, 336, {
                    bg: theme.colorRe,
                    text: 'Mobile 240w',
                }),
                mediaCondition: '(max-width: 767px)',
                intrinsicWidth: '240w',
                slotWidth: '(max-width: 480px) 120px, 500px',
                width: 300,
                height: 420,
            },
            {
                src: createPlaceholderBlobUrl(600, 840, {
                    bg: theme.colorFa,
                    text: 'Mobile 600w',
                }),
                mediaCondition: '(max-width: 767px)',
                intrinsicWidth: '600w',
                slotWidth: '(max-width: 480px) 120px, 500px',
            },
            {
                src: createPlaceholderBlobUrl(600, 300, {
                    bg: theme.colorMi,
                    text: 'Desktop 600w',
                }),
                mediaCondition: '(min-width: 768px)',
                intrinsicWidth: '600w',
                slotWidth: '(max-width: 1199px) 400px, 960px',
                width: 800,
                height: 400,
            },
            {
                src: createPlaceholderBlobUrl(1400, 700, {
                    bg: theme.colorLa,
                    text: 'Desktop 1400w',
                }),
                mediaCondition: '(min-width: 768px)',
                intrinsicWidth: '1400w',
                slotWidth: '(max-width: 1199px) 400px, 960px',
            },
        ],
    },
    play: async ({canvasElement, args}) => {
        const sources = canvasElement.querySelectorAll('source');
        expect(sources).toHaveLength(2);
        expect(sources[0].getAttribute('media')).toBe('(max-width: 767px)');
        expect(sources[0].getAttribute('sizes')).toBe('(max-width: 480px) 120px, 500px');
        expect(sources[0].getAttribute('srcset')).toBe(
            `${args.sources?.[0].src} 240w, ${args.sources?.[1].src} 600w`
        );
        expect(sources[1].getAttribute('media')).toBe('(min-width: 768px)');
        expect(sources[1].getAttribute('sizes')).toBe('(max-width: 1199px) 400px, 960px');
        expect(sources[1].getAttribute('srcset')).toBe(
            `${args.sources?.[2].src} 600w, ${args.sources?.[3].src} 1400w`
        );
    },
};

export const PixelDensityAndFormat: Story = {
    name: 'Pixel density & format switching',
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createPlaceholderBlobUrl(320, 200, {
            bg: theme.colorDo,
            text: 'PNG 1x fallback src',
            mimeType: 'image/png',
        }),
        width: 320,
        height: 200,
        alt: 'Pixel density and MIME format switching',
        sources: [
            {
                src: createPlaceholderBlobUrl(320, 200, {
                    bg: theme.colorMi,
                    text: 'WebP 1x',
                    mimeType: 'image/webp',
                }),
                type: 'image/webp',
                density: '1x',
            },
            {
                src: createPlaceholderBlobUrl(640, 400, {
                    bg: theme.colorSol,
                    text: 'WebP 2x',
                    mimeType: 'image/webp',
                }),
                type: 'image/webp',
                density: '2x',
            },
            {
                src: createPlaceholderBlobUrl(640, 400, {
                    bg: theme.colorRe,
                    text: 'PNG 2x',
                    mimeType: 'image/png',
                }),
                density: '2x',
            },
        ],
    },
    play: async ({canvasElement, args}) => {
        const sources = canvasElement.querySelectorAll('source');
        expect(sources).toHaveLength(2);
        expect(sources[0].getAttribute('type')).toBe('image/webp');
        expect(sources[0].hasAttribute('media')).toBe(false);
        expect(sources[0].hasAttribute('sizes')).toBe(false);
        expect(sources[0].getAttribute('srcset')).toBe(
            `${args.sources?.[0].src} 1x, ${args.sources?.[1].src} 2x`
        );
        expect(sources[1].hasAttribute('type')).toBe(false);
        expect(sources[1].hasAttribute('media')).toBe(false);
        expect(sources[1].hasAttribute('sizes')).toBe(false);
        expect(sources[1].getAttribute('srcset')).toBe(
            `${args.src} 1x, ${args.sources?.[2].src} 2x`
        );
    },
};

export const Loading: Story = {
    name: 'Loading state',
    parameters: {
        docs: {
            source: {
                code: '<Picture src="/images/photo.webp" width={400} height={260} alt="Loading image" />',
            },
        },
    },
    render: args => {
        const width = args.width ?? 400;
        const height = args.height ?? 260;
        const pendingSrc = useMemo(() => createPlaceholderBlobUrl(width, height), [height, width]);

        useEffect(() => {
            return () => {
                if (pendingSrc.startsWith('blob:')) {
                    URL.revokeObjectURL(pendingSrc);
                }
            };
        }, [pendingSrc]);

        return (
            <div
                onLoadCapture={event => {
                    event.stopPropagation();
                }}
                onErrorCapture={event => {
                    event.stopPropagation();
                }}>
                <Picture {...args} src={pendingSrc} width={width} height={height} />
            </div>
        );
    },
    args: {
        src: createImagePlaceholder(400, 260),
        width: 400,
        height: 260,
        alt: 'Loading image',
        loading: 'eager',
    },
    play: async ({canvasElement}) => {
        await waitFor(() => {
            const img = canvasElement.querySelector('img') as HTMLImageElement;
            expect(img.complete).toBe(true);
        });
        expect(canvasElement.querySelector('picture')?.className).toContain('loading');
        expect(canvasElement.querySelector('[class*="skeleton"]')).not.toBeNull();
    },
};

export const CustomSrc: Story = {
    name: 'Custom src',
    argTypes: {
        src: {
            control: 'text',
            table: {
                disable: false,
            },
        },
    },
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createPlaceholderBlobUrl(400, 260, {
            bg: theme.colorDo,
            text: 'Editable src (400×260)',
        }),
        width: 400,
        height: 260,
        alt: 'Custom source image',
    },
};

export const ErrorState: Story = {
    name: 'Error state',
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: 'data:image/png;base64,invalid',
        width: 400,
        height: 260,
        alt: 'Failed to load image',
        loading: 'eager',
    },
    play: async ({canvasElement}) => {
        await waitFor(() => {
            expect(
                canvasElement.querySelector('[class*="skeleton"][class*="error"]')
            ).not.toBeNull();
        });
        const skeleton = canvasElement.querySelector(
            '[class*="skeleton"][class*="error"]'
        ) as HTMLElement;
        expect(getComputedStyle(skeleton).borderTopWidth).toBe('2px');
        expect(skeleton.getBoundingClientRect().width).toBe(400);
        expect(skeleton.getBoundingClientRect().height).toBe(260);
    },
};

export const Responsive: Story = {
    parameters: {
        layout: 'fullscreen',
    },
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createImagePlaceholder(999, 666),
        width: 999,
        height: 666,
        alt: 'Image description',
    },
};
