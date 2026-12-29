import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';

import type {TableData} from './../types.ts';

export const useTableData = (tableDataProp: TableData) => {
    const [tableData, setTableData] = useSyncedState(tableDataProp, data => [...data]);

    return {tableData, setTableData};
};
