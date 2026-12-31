import {useSyncExternalStore} from 'react';

import {useMatchMedia} from '@/internal/hooks/useMatchMedia.tsx';

export const TOUCH_DEVICE_MEDIA_QUERY = '(hover: none) and (pointer: coarse)';

const subscribeNoop = () => () => {};
const getServerVolumeWritable = () => true;

let cachedVolumeWritable: boolean | null = null;

/**
 * Checks whether `HTMLMediaElement.volume` is writable in the current browser.
 * On iOS / iPadOS Safari, `volume` is read-only (always `1`) because audio output
 * is controlled exclusively by device hardware buttons.
 */
export const isMediaVolumeWritable = () => {
    if (cachedVolumeWritable !== null) {
        return cachedVolumeWritable;
    }
    if (typeof document === 'undefined') {
        return true;
    }
    try {
        const audio = document.createElement('audio');
        const targetVolume = audio.volume === 0.5 ? 0.25 : 0.5;
        audio.volume = targetVolume;
        cachedVolumeWritable = audio.volume === targetVolume;
    } catch {
        cachedVolumeWritable = false;
    }
    return cachedVolumeWritable;
};

/** Resets the cached writability probe result (intended for unit tests). */
export const resetMediaVolumeWritableCache = () => {
    cachedVolumeWritable = null;
};

/**
 * Returns whether an interactive volume slider should be displayed.
 * Returns `false` on touch-primary devices (smartphones/tablets matching
 * `(hover: none) and (pointer: coarse)`) and on platforms where
 * `HTMLMediaElement.volume` is read-only (such as iOS/iPadOS).
 */
export const useCanAdjustVolume = () => {
    const isTouchDevice = useMatchMedia(TOUCH_DEVICE_MEDIA_QUERY);
    const isVolumeWritable = useSyncExternalStore(
        subscribeNoop,
        isMediaVolumeWritable,
        getServerVolumeWritable
    );

    return !isTouchDevice && isVolumeWritable;
};
