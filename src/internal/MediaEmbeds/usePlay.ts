import type {SyntheticEvent, MutableRefObject} from 'react';
import {useCallback} from 'react';

import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';

import {PlayModes} from './types.ts';

export type Props<TElement> = {
    onPlay: (event: SyntheticEvent<TElement>) => void;
    onPause: (event: SyntheticEvent<TElement>) => void;
    embedRef: MutableRefObject<TElement | null>;
    sourceSignature?: string;
};

export const usePlay = <TElement extends HTMLMediaElement>({
    onPlay,
    onPause,
    embedRef,
    sourceSignature,
}: Props<TElement>) => {
    const [playMode, setPlayMode] = useSyncedState<string | undefined, PlayModes>(
        sourceSignature,
        () => PlayModes.pristine
    );

    const handlePlay = useCallback(
        (event: SyntheticEvent<TElement>) => {
            setPlayMode(PlayModes.play);
            onPlay(event);
        },
        [onPlay, setPlayMode]
    );

    const handlePause = useCallback(
        (event: SyntheticEvent<TElement>) => {
            setPlayMode(PlayModes.pause);
            onPause(event);
        },
        [onPause, setPlayMode]
    );

    const handleTogglePlay = useCallback(() => {
        if (playMode === PlayModes.play) {
            embedRef.current?.pause();
            setPlayMode(PlayModes.pause);
        } else {
            embedRef.current?.play();
            setPlayMode(PlayModes.play);
        }
    }, [playMode, embedRef, setPlayMode]);

    return {handlePlay, handlePause, handleTogglePlay, playMode};
};
