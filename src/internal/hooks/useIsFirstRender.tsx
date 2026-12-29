import {useRef} from 'react';

import {useSafeLayoutEffect} from './useSafeLayoutEffect.ts';

/**
 * React hook to detect first render
 * @example
 * const isFirst = useIsFirstRender();
 * useEffect(() => {
 *   !isFirst && doSomething();
 * }, [isFirst, doSomething]);
 */
export const useIsFirstRender = () => {
    const isFirst = useRef(true);

    useSafeLayoutEffect(() => {
        isFirst.current = false;
    }, []);

    // eslint-disable-next-line react-hooks/refs
    return isFirst.current;
};
