import {useCallback, useSyncExternalStore} from 'react';

const getServerSnapshot = () => false;

/**
 * React hook, use to match media queries
 * @see https://fireship.io/snippets/use-media-query-hook/
 */
export const useMatchMedia = (query: string) => {
    const subscribe = useCallback(
        (callback: () => void) => {
            if (typeof window === 'undefined' || !window.matchMedia) {
                return () => {};
            }
            const media = window.matchMedia(query);
            if (!media) {
                return () => {};
            }
            media.addEventListener('change', callback);
            return () => media.removeEventListener('change', callback);
        },
        [query]
    );

    const getSnapshot = useCallback(() => {
        if (typeof window === 'undefined' || !window.matchMedia) {
            return false;
        }
        return window.matchMedia(query)?.matches ?? false;
    }, [query]);

    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};
