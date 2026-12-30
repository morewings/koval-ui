export type MediaSource = {
    /**
     * Provide the media resource URL
     * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/source#src
     */
    src: string;
    /**
     * Provide the media resource MIME type (optionally including a codecs parameter)
     * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/source#type
     */
    type?: string;
    /**
     * Provide a CSS media query condition for selecting this media source
     * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/source#media
     * @see https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries
     */
    mediaCondition?: string;
};

export enum PlayModes {
    play = 'play',
    pause = 'pause',
    pristine = 'pristine',
}
