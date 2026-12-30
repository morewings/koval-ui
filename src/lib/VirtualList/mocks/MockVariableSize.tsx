import type {FC} from 'react';
import {uniqueNamesGenerator} from 'unique-names-generator';

import {Dl} from '@/lib/Text';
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

const getPlaceholder = (height: number, bg: string) => {
    const key = `${height}-${bg}`;
    const cached = placeholderCache.get(key);
    if (cached) return cached;
    const url = createImagePlaceholder(160, height, {bg});
    placeholderCache.set(key, url);
    return url;
};

export type Props = {
    header: string;
    description: string;
    character: string;
    seed: number;
};

const sizes: string[] = [
    '-35',
    '-10',
    '0',
    '15',
    '35',
    '50',
    '65',
    '75',
    '90',
    '100',
    '110',
    '125',
    '145',
    '170',
    '190',
    '200',
    '230',
    '245',
    '265',
    '330',
];

export const MockVariableSize: FC<Props> = ({header, description, character, seed}) => {
    const test =
        160 +
        Number(
            uniqueNamesGenerator({
                dictionaries: [sizes],
                seed,
            })
        );
    return (
        <div className={classes.wrapper}>
            <div className={classes.info}>
                <Picture
                    src={getPlaceholder(test, COLORS[Math.abs(seed) % COLORS.length])}
                    width={160}
                    height={test}
                    alt={description}
                />
                <Dl>
                    <dt>Animal</dt>
                    <dd>
                        {header}. {description}
                    </dd>
                    <dt>Character</dt>
                    <dd>{character}</dd>
                </Dl>
            </div>
        </div>
    );
};
