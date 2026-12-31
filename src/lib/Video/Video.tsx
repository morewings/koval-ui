import type {SyntheticEvent} from 'react';
import {useCallback, forwardRef, useMemo} from 'react';
import classNames from 'classnames';
import {useLocalTheme} from 'css-vars-hook';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';
import {
    IconPause,
    IconPlay,
    IconVolume,
    IconVolumeOff,
    IconFullscreen,
    IconPictureInPicture,
    IconDownloadVideo,
    IconVideo,
} from '@/internal/Icons';
import {useInternalRef} from '@/internal/hooks/useInternalRef.ts';
import type {MediaSource} from '@/internal/MediaEmbeds';
import {
    getFileName,
    getMediaSourceSignature,
    usePlay,
    PlayModes,
    useLoadingState,
    useTime,
    useSound,
} from '@/internal/MediaEmbeds';
import rangeInputClasses from '@/internal/MediaEmbeds/RangeInput.module.css';

import classes from './Video.module.css';
import {useFullscreen} from './useFullscreen.ts';

enum PreloadModes {
    none = 'none',
    metadata = 'metadata',
    auto = 'auto',
}

export type Props = DataAttributes &
    LibraryProps & {
        /**
         * Set the width of the video file
         * @see https://koval.support/docs/embeds/video
         */
        width?: number | '100%';
        /**
         * Set the height of the video file
         */
        height?: number;
        /**
         * A URL for an image to be shown while the video is downloading.
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video#poster
         */
        poster?: string;
        /**
         * Enable to automatically seek back to the start upon reaching the end of the video
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video#loop
         */
        loop?: boolean;
        /**
         * Enable to silence the audio during playback
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video#muted
         */
        muted?: boolean;
        /**
         * Select loading mode
         * `none` – video shouldn't be preloaded.
         * `metadata` – only video metadata (for example, length) is fetched.
         * `auto` – whole video file can be downloaded.
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video#preload
         */
        preload?: keyof typeof PreloadModes;
        /**
         * Enable to play video automatically when it loads
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video#autoplay
         */
        autoPlay?: boolean;
        /**
         * Enable Picture-in-picture mode
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video#disablepictureinpicture
         */
        enablePictureInPicture?: boolean;
        /**
         * Display the download video button
         */
        showDownload?: boolean;
        /**
         * Show the fullscreen mode button
         */
        enableFullscreen?: boolean;
        /**
         * Show video play controls
         */
        showControls?: boolean;
        /**
         * Show video title
         */
        showTitle?: boolean;
        /**
         * Provide a title for the video
         */
        title?: string;
        /**
         * Set a callback to run when the video is buffered enough to play on the user side
         */
        onReady?: (event: SyntheticEvent<HTMLVideoElement>) => void;
        /**
         * Set a callback to capture video errors
         */
        onError?: (event: SyntheticEvent<HTMLVideoElement>) => void;
        /**
         * Set a callback to run when the user plays the video
         */
        onPlay?: (event: SyntheticEvent<HTMLVideoElement>) => void;
        /**
         * Set a callback to run when the user pauses the video
         */
        onPause?: (event: SyntheticEvent<HTMLVideoElement>) => void;
    } & (
        | {
              /**
               * Provide video URL. Mutually exclusive with `sources`
               * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video#src
               */
              src: string;
              /**
               * Provide video sources configs array. Mutually exclusive with `src`
               * @see MediaSource
               * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/source
               */
              sources?: never;
          }
        | {
              /**
               * Provide video URL. Mutually exclusive with `sources`
               * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video#src
               */
              src?: never;
              /**
               * Provide video sources configs array. Mutually exclusive with `src`
               * @see MediaSource
               * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/source
               */
              sources: MediaSource[];
          }
    );

const getFormattedTime = (totalSeconds = 0) => {
    const minutes = new Intl.NumberFormat(undefined, {minimumIntegerDigits: 2}).format(
        Math.floor(totalSeconds / 60)
    );
    const seconds = new Intl.NumberFormat(undefined, {minimumIntegerDigits: 2}).format(
        Math.floor(totalSeconds % 60)
    );
    return `${minutes}:${seconds}`;
};

const normalizeSize = (size?: number | string) => {
    if (typeof size === 'string') {
        return size;
    } else {
        return `${size}px`;
    }
};

/**
 * @see https://koval.support/docs/embeds/video
 */
export const Video = forwardRef<HTMLVideoElement, Props>(
    (
        {
            className,
            width = '100%',
            height,
            poster,
            src,
            sources,
            loop = false,
            muted: mutedProp = false,
            preload = PreloadModes.auto,
            autoPlay = false,
            enablePictureInPicture = true,
            showDownload = true,
            enableFullscreen = true,
            showControls = true,
            showTitle = true,
            title,
            onReady = () => {},
            onError = () => {},
            onPlay = () => {},
            onPause = () => {},
            ...nativeProps
        },
        ref
    ) => {
        const embedRef = useInternalRef(ref);

        const hasSources = Boolean(sources && sources.length > 0);
        const resolvedSrc = hasSources ? undefined : src;
        const fallbackSrc = hasSources ? sources?.[0]?.src : src;
        const sourceSignature = useMemo(
            () => getMediaSourceSignature(src, sources),
            [sources, src]
        );

        const {playMode, handleTogglePlay, handlePlay, handlePause} = usePlay<HTMLVideoElement>({
            embedRef,
            onPlay,
            onPause,
            sourceSignature,
        });

        const {
            handleLoadedMetaData,
            handleError,
            handleCanPlay,
            readyToPlay,
            duration,
            currentSrc,
        } = useLoadingState<HTMLVideoElement>({
            embedRef,
            sourceSignature,
            fallbackSrc,
            onError,
            onReady,
        });

        const {isFullScreen, handleFullscreen} = useFullscreen(embedRef);

        const {volume, handleSetVolume, muted, handleToggleMuted, canAdjustVolume} = useSound({
            embedRef,
            mutedProp,
        });

        const {handleSetTime, currentTime} = useTime({embedRef, playMode, sourceSignature});

        const IconTogglePlay = useMemo(() => {
            return playMode === PlayModes.pause || playMode === PlayModes.pristine
                ? IconPlay
                : IconPause;
        }, [playMode]);

        const IconToggleVolume = useMemo(() => {
            return muted ? IconVolumeOff : IconVolume;
        }, [muted]);

        const handlePip = useCallback(() => {
            embedRef.current?.requestPictureInPicture?.();
        }, [embedRef]);

        const {LocalRoot} = useLocalTheme();

        const theme = useMemo(
            () => ({width: normalizeSize(width), height: normalizeSize(height)}),
            [height, width]
        );

        return (
            <LocalRoot theme={theme} className={classes.container}>
                <video
                    {...nativeProps}
                    title={title}
                    src={resolvedSrc}
                    poster={poster}
                    className={classNames(classes.video, className)}
                    controls={isFullScreen}
                    width={width}
                    loop={loop}
                    muted={muted}
                    preload={preload}
                    autoPlay={autoPlay}
                    disablePictureInPicture={!enablePictureInPicture}
                    onCanPlay={handleCanPlay}
                    onError={handleError}
                    onLoadedMetadata={handleLoadedMetaData}
                    onPause={handlePause}
                    onPlay={handlePlay}
                    ref={embedRef}>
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
                </video>
                {playMode === PlayModes.pristine && (
                    <div className={classes.overlayButton}>
                        <button
                            onClick={handleTogglePlay}
                            className={classNames({[classes.loading]: !readyToPlay})}>
                            <IconPlay className={classes.icon} />
                        </button>
                    </div>
                )}
                {playMode !== PlayModes.pristine && showTitle && (
                    <div className={classes.overlayTitle}>
                        <IconVideo className={classes.icon} />
                        <span className={classes.title}>{title || getFileName(currentSrc)}</span>
                        {showDownload && (
                            <a
                                href={currentSrc}
                                download={getFileName(currentSrc)}
                                className={classes.button}>
                                <IconDownloadVideo className={classes.icon} />
                            </a>
                        )}
                    </div>
                )}
                {playMode !== PlayModes.pristine && showControls && (
                    <div className={classes.overlayControls}>
                        <div className={classes.timelineContainer}>
                            <input
                                className={classNames(rangeInputClasses.range, classes.range)}
                                type="range"
                                onChange={handleSetTime}
                                value={currentTime}
                                name="seek"
                                min={0}
                                max={duration}
                                step={1}
                            />
                        </div>
                        <div className={classes.buttonsContainer}>
                            <div className={classes.left}>
                                <button className={classes.buttonBig} onClick={handleTogglePlay}>
                                    <IconTogglePlay className={classes.icon} />
                                </button>
                                <div className={classes.timeStamp}>
                                    <span className={classes.time}>
                                        {getFormattedTime(currentTime)}
                                    </span>
                                    <span className={classes.spacer}>/</span>
                                    <span className={classes.time}>
                                        {getFormattedTime(duration)}
                                    </span>
                                </div>
                            </div>

                            <div className={classes.right}>
                                <fieldset className={classes.volume}>
                                    <button className={classes.button} onClick={handleToggleMuted}>
                                        <IconToggleVolume className={classes.icon} />
                                    </button>
                                    {canAdjustVolume && (
                                        <input
                                            type="range"
                                            name="volume"
                                            min={0}
                                            max={1}
                                            step={0.01}
                                            value={muted ? 0 : volume}
                                            onChange={handleSetVolume}
                                            className={classNames(
                                                rangeInputClasses.range,
                                                classes.range
                                            )}
                                        />
                                    )}
                                </fieldset>
                                {enablePictureInPicture && (
                                    <button className={classes.button} onClick={handlePip}>
                                        <IconPictureInPicture className={classes.icon} />
                                    </button>
                                )}
                                {enableFullscreen && (
                                    <button className={classes.button} onClick={handleFullscreen}>
                                        <IconFullscreen className={classes.icon} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </LocalRoot>
        );
    }
);

Video.displayName = 'Video';
