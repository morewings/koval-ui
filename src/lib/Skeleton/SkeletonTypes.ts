export type Unit = number | 'fluid';

export type SkeletonProps = {
    /**
     * Width of the skeleton placeholder in pixels, or `'fluid'` for 100%
     * @see https://koval.support/docs/content/skeleton
     */
    width?: Unit;
    /** Height of the skeleton placeholder in pixels, or `'fluid'` for 100% */
    height?: Unit;
    /** Vertical margin around the placeholder in pixels */
    marginY?: number;
    /** Horizontal margin around the placeholder in pixels */
    marginX?: number;
};
