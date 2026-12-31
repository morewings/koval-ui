import type {ReactNode, SyntheticEvent} from 'react';
import {forwardRef, useMemo} from 'react';
import classNames from 'classnames';
import {useLocalTheme} from 'css-vars-hook';

import {Picture} from '@/lib/Picture';
import {
    IconPlay,
    IconPause,
    IconVolume,
    IconVolumeOff,
    IconAudio,
    IconDownloadVideo,
} from '@/internal/Icons';
import {useInternalRef} from '@/internal/hooks/useInternalRef.ts';
import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';
import type {MediaSource} from '@/internal/MediaEmbeds';
import {
    PlayModes,
    usePlay,
    getFileName,
    getMediaSourceSignature,
    useLoadingState,
    getFormattedTime,
    useTime,
    useSound,
} from '@/internal/MediaEmbeds';
import rangeInputClasses from '@/internal/MediaEmbeds/RangeInput.module.css';

import classes from './Audio.module.css';

type Element = HTMLAudioElement;

export type Props = DataAttributes &
    LibraryProps & {
        /**
         * A URL for an image to be shown left to audio controls.
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/audio#poster
         * @see https://koval.support/docs/embeds/audio
         */
        poster?: string;
        /**
         * Set a callback to run when the audio is buffered enough to play on the user side
         */
        onReady?: (event: SyntheticEvent<Element>) => void;
        /**
         * Set a callback to capture audio errors
         */
        onError?: (event: SyntheticEvent<Element>) => void;
        /**
         * Set a callback to run when the user plays the audio
         */
        onPlay?: (event: SyntheticEvent<Element>) => void;
        /**
         * Set a callback to run when the user pauses the audio
         */
        onPause?: (event: SyntheticEvent<Element>) => void;
        /**
         * Provide a title for the audio
         */
        title?: string;
        /** Optional fallback content rendered inside the audio element */
        children?: ReactNode;
    } & (
        | {
              /**
               * Provide audio file URL. Mutually exclusive with `sources`
               * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/audio#src
               */
              src: string;
              /**
               * Provide audio sources configs array. Mutually exclusive with `src`
               * @see MediaSource
               * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/source
               */
              sources?: never;
          }
        | {
              /**
               * Provide audio file URL. Mutually exclusive with `sources`
               * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/audio#src
               */
              src?: never;
              /**
               * Provide audio sources configs array. Mutually exclusive with `src`
               * @see MediaSource
               * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/source
               */
              sources: MediaSource[];
          }
    );

/**
 * @see https://koval.support/docs/embeds/audio
 */
export const Audio = forwardRef<HTMLAudioElement, Props>(
    (
        {
            children,
            className,
            onReady = () => {},
            onPlay = () => {},
            onPause = () => {},
            onError = () => {},
            src,
            poster,
            title,
            sources,
            ...nativeProps
        },
        refProp
    ) => {
        const embedRef = useInternalRef(refProp);

        const hasSources = Boolean(sources && sources.length > 0);
        const resolvedSrc = hasSources ? undefined : src;
        const fallbackSrc = hasSources ? sources?.[0]?.src : src;
        const sourceSignature = useMemo(
            () => getMediaSourceSignature(src, sources),
            [sources, src]
        );

        const {
            handleLoadedMetaData,
            handleError,
            handleCanPlay,
            readyToPlay,
            duration,
            currentSrc,
        } = useLoadingState<HTMLAudioElement>({
            embedRef,
            sourceSignature,
            fallbackSrc,
            onError,
            onReady,
        });

        const {handlePlay, handleTogglePlay, handlePause, playMode} = usePlay<HTMLAudioElement>({
            embedRef,
            onPlay,
            onPause,
            sourceSignature,
        });

        const {handleSetTime, currentTime} = useTime({embedRef, playMode, sourceSignature});

        const {volume, handleSetVolume, muted, handleToggleMuted, canAdjustVolume} = useSound({
            embedRef,
            mutedProp: false,
        });

        const {LocalRoot} = useLocalTheme();

        const theme = useMemo(() => ({background: poster ? `url(${poster})` : 'none'}), [poster]);

        const PlayIcon =
            playMode === PlayModes.pause || playMode === PlayModes.pristine ? IconPlay : IconPause;

        return (
            <LocalRoot
                {...nativeProps}
                theme={theme}
                className={classNames(classes.wrapper, className)}>
                <div className={classes.title}>
                    <IconAudio className={classes.icon} />
                    <span className={classes.text}>{title || getFileName(currentSrc)}</span>
                    <a
                        className={classes.download}
                        href={currentSrc}
                        download={getFileName(currentSrc)}>
                        <IconDownloadVideo />
                    </a>
                </div>
                <div className={classNames(classes.audio, {[classes.noPoster]: !poster})}>
                    {poster && (
                        <Picture className={classes.poster} src={poster} height={111} width={111} />
                    )}
                    <div className={classes.playWrapper}>
                        <button
                            onClick={handleTogglePlay}
                            className={classNames(classes.playControl, {
                                [classes.loading]: !readyToPlay,
                            })}>
                            <PlayIcon className={classes.icon} />
                        </button>
                    </div>
                    <div className={classes.rangeControls}>
                        <div className={classes.control}>
                            <div className={classes.time}>
                                {getFormattedTime(currentTime)}/{getFormattedTime(duration)}
                            </div>
                            <div className={classes.volumeControl}>
                                <button className={classes.mutedButton} onClick={handleToggleMuted}>
                                    {muted ? (
                                        <IconVolumeOff className={classes.volumeIcon} />
                                    ) : (
                                        <IconVolume className={classes.volumeIcon} />
                                    )}
                                </button>
                                {canAdjustVolume && (
                                    <input
                                        min={0}
                                        max={1}
                                        step={0.01}
                                        type="range"
                                        name="volume"
                                        value={muted ? 0 : volume}
                                        onChange={handleSetVolume}
                                        className={classNames(
                                            rangeInputClasses.range,
                                            classes.volumeInput
                                        )}
                                    />
                                )}
                            </div>
                        </div>
                        <div className={classes.control}>
                            <input
                                onChange={handleSetTime}
                                value={currentTime}
                                type="range"
                                className={classNames(
                                    rangeInputClasses.range,
                                    classes.navigationInput
                                )}
                                name="seek"
                                min={0}
                                max={duration}
                                step={1}
                            />
                        </div>
                    </div>
                    <audio
                        className={classes.nativePlayer}
                        ref={embedRef}
                        src={resolvedSrc}
                        onPlay={handlePlay}
                        onPause={handlePause}
                        onLoadedMetadata={handleLoadedMetaData}
                        onCanPlay={handleCanPlay}
                        onError={handleError}
                        muted={muted}>
                        {sources?.map(({src: sourceSrc, type, mediaCondition}, index) => {
                            const normalizedType = type?.trim() || undefined;
                            const normalizedMedia = mediaCondition?.trim() || undefined;
                            return (
                                <source
                                    key={`${sourceSrc}\0${normalizedType ?? ''}\0${normalizedMedia ?? ''}\0${index}`}
                                    src={sourceSrc}
                                    type={normalizedType}
                                    media={normalizedMedia}
                                />
                            );
                        })}
                        {children}
                    </audio>
                </div>
            </LocalRoot>
        );
    }
);

Audio.displayName = 'Audio';
