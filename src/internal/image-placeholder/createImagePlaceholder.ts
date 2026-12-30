import {theme as themePodil} from '@/lib/Theme/theme.ts';

export type ImagePlaceholderMimeType = 'image/png' | 'image/webp' | 'image/jpeg';

export type ImagePlaceholderOptions = {
    bg?: string;
    fg?: string;
    text?: string;
    frame?: boolean;
    mimeType?: ImagePlaceholderMimeType;
};

const toLinearChannel = (channel: number) => {
    const normalized = channel / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
};

const getContrastingTextColor = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
): string => {
    if (width <= 0 || height <= 0) return '#ffffff';

    const [rawR, rawG, rawB, rawA] = ctx.getImageData(0, 0, 1, 1).data;
    // Composite semi-transparent backgrounds over white before computing relative luminance
    const alpha = rawA / 255;
    const r = rawR * alpha + 255 * (1 - alpha);
    const g = rawG * alpha + 255 * (1 - alpha);
    const b = rawB * alpha + 255 * (1 - alpha);
    const luminance =
        0.2126 * toLinearChannel(r) + 0.7152 * toLinearChannel(g) + 0.0722 * toLinearChannel(b);

    return luminance > 0.179 ? '#000000' : '#ffffff';
};

const drawDotGrid = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    minSide: number,
    inset: number,
    fg: string
) => {
    ctx.save();
    const step = Math.max(18, Math.round(minSide / 14 / 6) * 6);
    const dotSize = minSide >= 240 ? 1.5 : 1;
    const startX = inset + step;
    const endX = width - inset - step / 2;
    const startY = inset + step;
    const endY = height - inset - step / 2;

    ctx.globalAlpha = 0.12;
    ctx.fillStyle = fg;

    for (let y = startY; y <= endY; y += step) {
        for (let x = startX; x <= endX; x += step) {
            ctx.fillRect(x - dotSize / 2, y - dotSize / 2, dotSize, dotSize);
        }
    }

    ctx.restore();
};

const drawFrame = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    minSide: number,
    inset: number,
    color: string
) => {
    const right = width - inset;
    const bottom = height - inset;
    const bracketLen = Math.max(10, Math.round(minSide * 0.08));

    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(inset, inset + bracketLen);
    ctx.lineTo(inset, inset);
    ctx.lineTo(inset + bracketLen, inset);
    // Top-right
    ctx.moveTo(right - bracketLen, inset);
    ctx.lineTo(right, inset);
    ctx.lineTo(right, inset + bracketLen);
    // Bottom-right
    ctx.moveTo(right, bottom - bracketLen);
    ctx.lineTo(right, bottom);
    ctx.lineTo(right - bracketLen, bottom);
    // Bottom-left
    ctx.moveTo(inset + bracketLen, bottom);
    ctx.lineTo(inset, bottom);
    ctx.lineTo(inset, bottom - bracketLen);
    ctx.stroke();

    ctx.restore();
};

export const createImagePlaceholder = (
    width: number,
    height: number,
    options?: ImagePlaceholderOptions
): string => {
    const {
        bg = themePodil.colorDo,
        fg,
        text = `${width}×${height}`,
        frame = true,
        mimeType = 'image/webp',
    } = options ?? {};

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const minSide = Math.min(width, height);
    const inset = Math.max(8, Math.round(minSide * 0.06));

    // Base fill
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const foregroundColor = fg ?? getContrastingTextColor(ctx, width, height);

    // Subtle 6px-rhythm dot grid inside the frame
    if (frame && minSide >= 96) {
        drawDotGrid(ctx, width, height, minSide, inset, foregroundColor);
    }

    // Thick corner brackets only, using the same contrast color as text
    if (frame && minSide >= 48) {
        drawFrame(ctx, width, height, minSide, inset, foregroundColor);
    }

    // Centered primary label
    const fontSize = Math.max(12, Math.min(56, Math.round(minSide / 10)));
    ctx.fillStyle = foregroundColor;
    ctx.font = `${themePodil.fontWeightNormal} ${fontSize}px 'Rubik Variable', system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2);

    return canvas.toDataURL(mimeType);
};
