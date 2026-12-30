import type {ChangeEvent, MutableRefObject} from 'react';
import {useCallback, useEffect} from 'react';

import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';

import {PlayModes} from './types.ts';

export type Props = {
    embedRef: MutableRefObject<HTMLMediaElement | null>;
    playMode: keyof typeof PlayModes;
    sourceSignature?: string;
};

export const useTime = ({embedRef, playMode, sourceSignature}: Props) => {
    const [currentTime, setCurrentTime] = useSyncedState<string | undefined, number>(
        sourceSignature,
        () => 0
    );

    useEffect(() => {
        const handler = () => {
            embedRef.current?.currentTime &&
                playMode === PlayModes.play &&
                embedRef.current?.currentTime !== currentTime &&
                setCurrentTime(embedRef.current?.currentTime);
        };
        const intervalId = setInterval(handler, 1000);
        return () => {
            clearInterval(intervalId);
        };
    }, [currentTime, playMode, embedRef, setCurrentTime]);

    const handleSetTime = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            setCurrentTime(event.target.valueAsNumber);
            embedRef.current!.currentTime = event.target.valueAsNumber;
        },
        [embedRef, setCurrentTime]
    );

    return {handleSetTime, currentTime, setCurrentTime};
};
