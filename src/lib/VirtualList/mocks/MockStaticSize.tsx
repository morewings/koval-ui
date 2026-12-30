import type {FC} from 'react';

import {H3, Dl} from '@/lib/Text';
import {Picture} from '@/lib/Picture';
import {theme} from '@/lib/Theme';
import {createImagePlaceholder} from '@/internal/image-placeholder';

import classes from './MockContent.module.css';

const COLORS = [
    theme.colorDo,
    theme.colorRe,
    theme.colorMi,
    theme.colorFa,
    theme.colorSol,
    theme.colorLa,
];

const placeholderCache = new Map<string, string>();

const getPlaceholder = (bg: string) => {
    const cached = placeholderCache.get(bg);
    if (cached) return cached;
    const url = createImagePlaceholder(122, 122, {bg});
    placeholderCache.set(bg, url);
    return url;
};

const getColorForText = (value: string) => {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
        hash += value.charCodeAt(i);
    }
    return COLORS[hash % COLORS.length];
};

export type Props = {
    header: string;
    description: string;
    character: string;
};

export const MockStaticSize: FC<Props> = ({header, description, character}) => {
    return (
        <div className={classes.wrapper}>
            <H3>{header}</H3>
            <div className={classes.info}>
                <Picture
                    src={getPlaceholder(getColorForText(character))}
                    width={122}
                    height={122}
                    alt={description}
                />
                <Dl>
                    <dt>Animal</dt>
                    <dd>{description}</dd>
                    <dt>Character</dt>
                    <dd>{character}</dd>
                </Dl>
            </div>
        </div>
    );
};
