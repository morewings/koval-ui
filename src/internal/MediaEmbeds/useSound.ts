import type {ChangeEvent, MutableRefObject} from 'react';
import {useCallback, useEffect, useState} from 'react';

import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';

import {useCanAdjustVolume} from './useCanAdjustVolume.ts';

export type Props = {
    embedRef: MutableRefObject<HTMLMediaElement | null>;
    mutedProp: boolean;
};

export const useSound = ({embedRef, mutedProp}: Props) => {
    const canAdjustVolume = useCanAdjustVolume();
    const [volume, setVolume] = useState(0);
    const handleSetVolume = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            setVolume(event.target.valueAsNumber);
            if (embedRef.current) {
                embedRef.current.volume = event.target.valueAsNumber;
            }
        },
        [embedRef]
    );

    const [muted, setMuted] = useSyncedState(mutedProp);

    const handleToggleMuted = useCallback(() => {
        setMuted(prevMuted => !prevMuted);
    }, [setMuted]);

    useEffect(() => {
        setVolume(Number(embedRef.current?.volume || 0));
    }, [muted, embedRef]);

    return {volume, handleSetVolume, muted, handleToggleMuted, setVolume, canAdjustVolume};
};
