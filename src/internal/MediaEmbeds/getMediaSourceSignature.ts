import type {MediaSource} from './types.ts';

export const getMediaSourceSignature = (src?: string, sources?: MediaSource[]): string => {
    if (sources && sources.length > 0) {
        return `sources:${sources
            .map(
                item =>
                    `${item.src}\0${item.type?.trim() ?? ''}\0${item.mediaCondition?.trim() ?? ''}`
            )
            .join('|')}`;
    }
    return `src:${src ?? ''}`;
};
