import {useEffect} from 'react';
import type {SortingState} from '@tanstack/react-table';

import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';

// import type {ProcessingModes} from './types.ts';

export type Props = {
    sortingProp: SortingState;
    onSortingChange: (sortingState: SortingState) => void;
    // processingMode?: keyof typeof ProcessingModes;
};

export const useSorting = ({sortingProp, onSortingChange}: Props) => {
    const [sorting, setSorting] = useSyncedState(sortingProp);

    useEffect(() => {
        onSortingChange(sorting);
    }, [onSortingChange, sorting]);

    return {sorting, setSorting};
};
