import type {ColumnFiltersState} from '@tanstack/react-table';
import {useEffect} from 'react';

import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';

export type Props = {
    columnFiltersProp: ColumnFiltersState;
    onFiltersChange: (filterState: ColumnFiltersState) => void;
};

export const useColumnFilters = ({columnFiltersProp, onFiltersChange}: Props) => {
    const [columnFilters, setColumnFilters] = useSyncedState(columnFiltersProp);

    useEffect(() => {
        onFiltersChange(columnFilters);
    }, [onFiltersChange, columnFilters]);

    return {columnFilters, setColumnFilters};
};
