import type {MutableRefObject} from 'react';

import {useResizeObserver} from '@/internal/hooks/useResizeObserverNew.ts';

export type Props = {
    width: number;
    ref: MutableRefObject<HTMLElement | null>;
};

export const useResponsiveWidth = ({width, ref}: Props) => {
    const rect = useResizeObserver(ref);
    return typeof rect?.width === 'number' ? rect.width : width;
};
