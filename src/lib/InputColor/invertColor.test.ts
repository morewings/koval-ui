import {describe, expect, test} from 'vitest';

import {invertColor} from './invertColor.ts';

describe('invertColor', () => {
    test('returns empty string for undefined or empty input', () => {
        expect(invertColor()).toBe('');
        expect(invertColor('')).toBe('');
    });

    test('inverts 3-digit and 6-digit hex colors with and without # and zero-pads output', () => {
        expect(invertColor('#ff00ff')).toBe('#00ff00');
        expect(invertColor('ff00ff')).toBe('#00ff00');
        expect(invertColor('#f0a')).toBe('#00ff55');
        expect(invertColor('f0a')).toBe('#00ff55');
        expect(invertColor('#abcdef')).toBe('#543210');
        expect(invertColor('#000000')).toBe('#ffffff');
        expect(invertColor('#ffffff')).toBe('#000000');
    });

    test('returns contrasting black or white around luminance threshold 186 when bw is true', () => {
        expect(invertColor('#000000', true)).toBe('#FFFFFF');
        expect(invertColor('#ffffff', true)).toBe('#000000');
        expect(invertColor('#fff', true)).toBe('#000000');
        expect(invertColor('#000', true)).toBe('#FFFFFF');
        expect(invertColor('#bbbbbb', true)).toBe('#000000');
        expect(invertColor('#bababa', true)).toBe('#FFFFFF');
    });

    test('throws on invalid hex color lengths', () => {
        expect(() => invertColor('#12')).toThrow('Invalid HEX color.');
        expect(() => invertColor('#12345')).toThrow('Invalid HEX color.');
        expect(() => invertColor('#1234567')).toThrow('Invalid HEX color.');
    });
});
