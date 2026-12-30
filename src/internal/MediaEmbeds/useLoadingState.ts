import type {MutableRefObject, SyntheticEvent} from 'react';
import {useCallback, useEffect, useRef} from 'react';

import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';

export type Props<TElement extends HTMLMediaElement = HTMLMediaElement> = {
    embedRef: MutableRefObject<TElement | null>;
    sourceSignature: string;
    fallbackSrc?: string;
    onReady: (event: SyntheticEvent<TElement>) => void;
    onError: (event: SyntheticEvent<TElement>) => void;
};

export const useLoadingState = <TElement extends HTMLMediaElement = HTMLMediaElement>({
    embedRef,
    sourceSignature,
    fallbackSrc,
    onReady,
    onError,
}: Props<TElement>) => {
    const [duration, setDuration] = useSyncedState<string, number>(sourceSignature, () => 0);
    const [readyToPlay, setReadyToPlay] = useSyncedState<string, boolean>(
        sourceSignature,
        () => false
    );
    const [currentSrc, setCurrentSrc] = useSyncedState<string, string | undefined>(
        sourceSignature,
        () => fallbackSrc
    );

    const prevSignatureRef = useRef(sourceSignature);

    useEffect(() => {
        if (prevSignatureRef.current !== sourceSignature) {
            prevSignatureRef.current = sourceSignature;
            embedRef.current?.load();
        }
    }, [embedRef, sourceSignature]);

    const handleLoadedMetaData = useCallback(() => {
        const node = embedRef.current;
        if (node?.duration && Number.isFinite(node.duration)) {
            setDuration(node.duration);
        }
        if (node?.currentSrc) {
            setCurrentSrc(node.currentSrc);
        }
    }, [embedRef, setCurrentSrc, setDuration]);

    const handleCanPlay = useCallback(
        (event: SyntheticEvent<TElement>) => {
            setReadyToPlay(true);
            if (embedRef.current?.currentSrc) {
                setCurrentSrc(embedRef.current.currentSrc);
            }
            onReady(event);
        },
        [embedRef, onReady, setCurrentSrc, setReadyToPlay]
    );

    const handleError = useCallback(
        (event: SyntheticEvent<TElement>) => {
            onError(event);
        },
        [onError]
    );

    return {
        handleLoadedMetaData,
        readyToPlay,
        handleCanPlay,
        handleError,
        duration,
        currentSrc: currentSrc ?? fallbackSrc,
    };
};
