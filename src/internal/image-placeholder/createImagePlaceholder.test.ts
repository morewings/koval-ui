import {afterEach, describe, expect, test, vi} from 'vitest';

import {createImagePlaceholder} from './index.ts';

const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load placeholder image'));
        img.src = src;
    });

const captureCanvas = () => {
    let createdCanvas: HTMLCanvasElement | undefined;
    const originalCreateElement = document.createElement.bind(document);

    vi.spyOn(document, 'createElement').mockImplementation(((
        tagName: string,
        options?: ElementCreationOptions
    ) => {
        const element = originalCreateElement(tagName, options);
        if (tagName === 'canvas') {
            createdCanvas = element as HTMLCanvasElement;
        }
        return element;
    }) as typeof document.createElement);

    return () => createdCanvas;
};

const captureStrokeStyles = (getCanvas: () => HTMLCanvasElement | undefined) => {
    const strokeStyles: (string | CanvasGradient | CanvasPattern)[] = [];
    const originalStroke = CanvasRenderingContext2D.prototype.stroke;

    const strokeSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'stroke').mockImplementation(((
        ...args: [path?: Path2D]
    ) => {
        const ctx = getCanvas()?.getContext('2d');
        if (ctx) {
            strokeStyles.push(ctx.strokeStyle);
            Reflect.apply(originalStroke, ctx, args);
        }
    }) as typeof CanvasRenderingContext2D.prototype.stroke);

    return {strokeStyles, strokeSpy};
};

describe('createImagePlaceholder', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('uses Podil colorDo default background and matching contrasting text and frame', async () => {
        const getCanvas = captureCanvas();
        const {strokeStyles, strokeSpy} = captureStrokeStyles(getCanvas);
        const fillTextSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'fillText');
        const strokeRectSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'strokeRect');

        const dataUrl = createImagePlaceholder(320, 180);

        expect(dataUrl.startsWith('data:image/webp;base64,')).toBe(true);

        const img = await loadImage(dataUrl);
        expect(img.naturalWidth).toBe(320);
        expect(img.naturalHeight).toBe(180);

        const ctx = getCanvas()?.getContext('2d');
        expect(ctx).not.toBeNull();
        // Podil colorDo (#e3a075) has relative luminance > 0.179, so foreground is #000000
        expect(ctx?.fillStyle).toBe('#000000');
        expect(strokeStyles).toEqual(['#000000']);
        expect(ctx?.textAlign).toBe('center');
        expect(ctx?.textBaseline).toBe('middle');
        // Corner pixel remains pure Podil colorDo background (#e3a075)
        expect(Array.from(ctx?.getImageData(0, 0, 1, 1).data ?? [])).toEqual([227, 160, 117, 255]);

        expect(fillTextSpy).toHaveBeenCalledTimes(1);
        expect(fillTextSpy).toHaveBeenCalledWith('320×180', 160, 90);
        expect(strokeRectSpy).not.toHaveBeenCalled();
        expect(strokeSpy).toHaveBeenCalledTimes(1);
    });

    test.each([
        ['#111111', '#ffffff'],
        ['#61483a', '#ffffff'],
        ['#2100ff', '#ffffff'],
        ['#e3a075', '#000000'],
        ['#ffffff', '#000000'],
        ['#ffdea6', '#000000'],
        ['#e2e8f0', '#000000'],
        ['lightyellow', '#000000'],
    ])('picks contrasting text and frame color %s -> %s', (bg, expectedColor) => {
        const getCanvas = captureCanvas();
        const {strokeStyles} = captureStrokeStyles(getCanvas);

        createImagePlaceholder(160, 120, {bg});

        expect(getCanvas()?.getContext('2d')?.fillStyle).toBe(expectedColor);
        expect(strokeStyles).toEqual([expectedColor]);
    });

    test.each(['image/png', 'image/webp', 'image/jpeg'] as const)(
        'supports %s mimeType and preserves requested dimensions',
        async mimeType => {
            const dataUrl = createImagePlaceholder(120, 80, {mimeType});

            expect(dataUrl.startsWith(`data:${mimeType};base64,`)).toBe(true);

            const img = await loadImage(dataUrl);
            expect(img.naturalWidth).toBe(120);
            expect(img.naturalHeight).toBe(80);
        }
    );

    test('omits corner brackets and dot grid when frame is false', () => {
        const strokeRectSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'strokeRect');
        const strokeSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'stroke');

        const withoutFrame = createImagePlaceholder(240, 180, {
            frame: false,
            mimeType: 'image/png',
        });

        expect(strokeRectSpy).not.toHaveBeenCalled();
        expect(strokeSpy).not.toHaveBeenCalled();

        const withFrame = createImagePlaceholder(240, 180, {
            frame: true,
            mimeType: 'image/png',
        });

        expect(strokeRectSpy).not.toHaveBeenCalled();
        expect(strokeSpy).toHaveBeenCalledTimes(1);
        expect(withFrame).not.toBe(withoutFrame);
    });

    test('applies custom background, foreground, and text to both text and frame', () => {
        const getCanvas = captureCanvas();
        const {strokeStyles} = captureStrokeStyles(getCanvas);
        const fillTextSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'fillText');

        const withText = createImagePlaceholder(240, 200, {
            bg: '#ff0000',
            fg: '#00ff00',
            text: 'Hero',
            mimeType: 'image/png',
        });

        const ctx = getCanvas()?.getContext('2d');
        expect(ctx).not.toBeNull();
        expect(Array.from(ctx?.getImageData(0, 0, 1, 1).data ?? [])).toEqual([255, 0, 0, 255]);
        expect(ctx?.fillStyle).toBe('#00ff00');
        expect(strokeStyles).toEqual(['#00ff00']);
        expect(ctx?.textAlign).toBe('center');
        expect(ctx?.textBaseline).toBe('middle');
        expect(fillTextSpy).toHaveBeenCalledTimes(1);
        expect(fillTextSpy).toHaveBeenCalledWith('Hero', 120, 100);

        const withoutText = createImagePlaceholder(240, 200, {
            bg: '#ff0000',
            fg: '#00ff00',
            text: '',
            mimeType: 'image/png',
        });

        expect(withText).not.toBe(withoutText);
    });

    test('scales font size with shorter side and clamps bounds', () => {
        const getCanvas = captureCanvas();
        const fillTextSpy = vi.spyOn(CanvasRenderingContext2D.prototype, 'fillText');

        createImagePlaceholder(40, 40);
        expect(getCanvas()?.getContext('2d')?.font).toContain('12px');
        expect(getCanvas()?.getContext('2d')?.font).not.toContain('600');
        expect(getCanvas()?.getContext('2d')?.font).toContain('Rubik Variable');
        expect(fillTextSpy).toHaveBeenCalledWith('40×40', 20, 20);

        createImagePlaceholder(400, 200);
        expect(getCanvas()?.getContext('2d')?.font).toContain('20px');

        createImagePlaceholder(1200, 800);
        expect(getCanvas()?.getContext('2d')?.font).toContain('56px');
    });

    test('returns an empty string when 2d canvas context is unavailable', () => {
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

        expect(createImagePlaceholder(100, 100)).toBe('');
    });
});
