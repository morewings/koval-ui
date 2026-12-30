import type {DetailedHTMLProps, ImgHTMLAttributes} from 'react';
import {useCallback, useMemo, forwardRef} from 'react';
import classNames from 'classnames';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';
import {useSyncedState} from '@/internal/hooks/useSyncedState.ts';
import {SkeletonShape} from '@/lib/Skeleton';

import classes from './Picture.module.css';

export type IntrinsicWidth = `${number}w`;
export type DensityDescriptor = `${number}x`;

export type Source = {
    /**
     * Provide the source image url
     * @see https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/src
     * @see https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Image_types
     */
    src: string;
    /**
     * Provide the source image MIME type
     * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/source#type
     */
    type?: string;
    /**
     * Provide media condition for the source image
     * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/source#media
     * @see https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries
     */
    mediaCondition?: string;
    /**
     * Provide the source image display width in pixels
     * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/source#width
     */
    width?: number;
    /**
     * Provide the source image display height in pixels
     * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/source#height
     */
    height?: number;
} & (
    | {
          /**
           * Provide the source image width descriptor. Has to be a positive integer directly followed by w. E.g. 480w
           * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/source#srcset
           * @see https://developer.mozilla.org/en-US/docs/Glossary/Intrinsic_Size
           */
          intrinsicWidth: IntrinsicWidth;
          /**
           * Provide width of the slot the image will fill when the media condition is true
           * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/source#sizes
           */
          slotWidth?: string;
          density?: never;
      }
    | {
          intrinsicWidth?: never;
          slotWidth?: never;
          /**
           * Provide the source image pixel density descriptor. Has to be a positive floating point number directly followed by x. E.g. 2x
           * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/source#srcset
           * @see https://developer.mozilla.org/en-US/docs/Glossary/Intrinsic_Size
           */
          density?: DensityDescriptor;
      }
);

type SourceMode = 'width' | 'density';

type Candidate = {
    src: string;
    descriptor: IntrinsicWidth | DensityDescriptor;
};

type SourceGroup = {
    key: string;
    mode: SourceMode;
    type?: string;
    media?: string;
    width?: number;
    height?: number;
    candidates: Candidate[];
    slotWidths: string[];
    hasExplicit1x: boolean;
};

type CompiledSource = {
    key: string;
    type?: string;
    media?: string;
    srcSet: string;
    sizes?: string;
    width?: number;
    height?: number;
};

const compileSources = (fallbackSrc: string, sources?: Source[]): CompiledSource[] => {
    if (!sources || sources.length === 0) {
        return [];
    }

    const groups = new Map<string, SourceGroup>();

    for (const item of sources) {
        const normalizedType = item.type?.trim() || undefined;
        const normalizedMedia = item.mediaCondition?.trim() || undefined;
        const mode: SourceMode = item.intrinsicWidth ? 'width' : 'density';
        const groupKey = `${normalizedType ?? ''}\0${normalizedMedia ?? ''}\0${mode}`;

        let group = groups.get(groupKey);
        if (!group) {
            group = {
                key: groupKey,
                mode,
                type: normalizedType,
                media: normalizedMedia,
                width: undefined,
                height: undefined,
                candidates: [],
                slotWidths: [],
                hasExplicit1x: false,
            };
            groups.set(groupKey, group);
        }

        if (item.intrinsicWidth) {
            group.candidates.push({src: item.src, descriptor: item.intrinsicWidth});
            const normalizedSlotWidth = item.slotWidth?.trim();
            if (normalizedSlotWidth && !group.slotWidths.includes(normalizedSlotWidth)) {
                group.slotWidths.push(normalizedSlotWidth);
            }
        } else {
            const descriptor: DensityDescriptor = item.density ?? '1x';
            if (Number.parseFloat(descriptor) === 1) {
                group.hasExplicit1x = true;
            }
            group.candidates.push({src: item.src, descriptor});
        }

        group.width ??= item.width;
        group.height ??= item.height;
    }

    const specificGroups: SourceGroup[] = [];
    const catchAllGroups: SourceGroup[] = [];

    for (const group of groups.values()) {
        if (group.type || group.media) {
            specificGroups.push(group);
        } else {
            catchAllGroups.push(group);
        }
    }

    return [...specificGroups, ...catchAllGroups].map(group => {
        const isCatchAll = !group.type && !group.media;
        const candidates =
            group.mode === 'density' && isCatchAll && !group.hasExplicit1x && Boolean(fallbackSrc)
                ? [{src: fallbackSrc, descriptor: '1x' as DensityDescriptor}, ...group.candidates]
                : group.candidates;
        const srcSet = candidates
            .map(candidate => `${candidate.src} ${candidate.descriptor}`)
            .join(', ');
        const sizes =
            group.mode === 'width' && group.slotWidths.length > 0
                ? group.slotWidths.join(', ')
                : undefined;

        return {
            key: `${group.key}\0${srcSet}`,
            type: group.type,
            media: group.media,
            srcSet,
            sizes,
            width: group.width,
            height: group.height,
        };
    });
};

export type Props = DataAttributes &
    LibraryProps & {
        /**
         * Provide default image url
         * @see https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/src
         * @see https://koval.support/docs/embeds/picture
         */
        src: string;
        /**
         * Set default image width
         * @see https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/width
         */
        width?: number;
        /**
         * Set default image height
         * @see https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/height
         */
        height?: number;
        /**
         * Provide alternate text to display when the image is not loaded or for use by assistive devices
         * @see https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/alt
         */
        alt?: string;
        /**
         * Provide alternative sources configs array
         * @see Source
         */
        sources?: Source[];
        /**
         * Set image loading behavior
         * @see https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/loading
         */
        loading?: DetailedHTMLProps<
            ImgHTMLAttributes<HTMLImageElement>,
            HTMLImageElement
        >['loading'];
    };

type LoadState = 'loading' | 'loaded' | 'error';

/**
 * @see https://koval.support/docs/embeds/picture
 */
export const Picture = forwardRef<HTMLPictureElement, Props>(
    ({className, alt, src, sources, width, height, loading = 'lazy', ...nativeProps}, ref) => {
        const compiledSources = useMemo(() => compileSources(src, sources), [sources, src]);
        const sourceSignature = useMemo(
            () => `${src}\0${compiledSources.map(s => `${s.key}\0${s.sizes ?? ''}`).join('|')}`,
            [compiledSources, src]
        );
        const [loadState, setLoadState] = useSyncedState<string, LoadState>(
            sourceSignature,
            () => 'loading'
        );

        const handleLoad = useCallback(() => {
            setLoadState('loaded');
        }, [setLoadState]);

        const handleError = useCallback(() => {
            setLoadState('error');
        }, [setLoadState]);

        const handleImgRef = useCallback(
            (node: HTMLImageElement | null) => {
                if (!node || !sourceSignature) {
                    return;
                }
                if (!src) {
                    setLoadState('error');
                    return;
                }
                if (node.complete) {
                    setLoadState(node.naturalWidth > 0 ? 'loaded' : 'error');
                }
            },
            [setLoadState, sourceSignature, src]
        );

        const isLoaded = loadState === 'loaded';
        const isError = loadState === 'error';

        return (
            <div className={classes.wrapper}>
                <picture
                    {...nativeProps}
                    className={classNames(
                        classes.picture,
                        {
                            [classes.loading]: !isLoaded,
                            [classes.pictureError]: isError && height !== undefined,
                        },
                        className
                    )}
                    ref={ref}>
                    {compiledSources.map(
                        ({key, type, media, srcSet, sizes, width: srcWidth, height: srcHeight}) => (
                            <source
                                key={key}
                                type={type}
                                media={media}
                                srcSet={srcSet}
                                sizes={sizes}
                                width={srcWidth}
                                height={srcHeight}
                            />
                        )
                    )}
                    <img
                        ref={handleImgRef}
                        width={width}
                        height={height}
                        loading={loading}
                        src={src}
                        alt={alt}
                        onLoad={handleLoad}
                        onError={handleError}
                    />
                </picture>
                {!isLoaded && (
                    <SkeletonShape
                        width={width}
                        height={height}
                        className={classNames(classes.skeleton, {
                            [classes.error]: isError,
                            [classes.sized]: isError && height !== undefined,
                        })}
                    />
                )}
            </div>
        );
    }
);

Picture.displayName = 'Picture';
