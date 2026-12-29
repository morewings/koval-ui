// @ts-expect-error TODO: maybe fix later
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import React, {memo, useCallback} from 'react';
import {Button, PopoverProvider} from 'storybook/internal/components';
import {MirrorIcon} from '@storybook/icons';

import {TOOL_ID} from '../constants';
import {ThemeList} from './ThemeList';
import {useGlobalThemesManager} from '../useGlobalThemes';

export const ThemeSwitcherTool = memo(function MyAddonSelector() {
    const {themes, setSelectedTheme} = useGlobalThemesManager();

    const handleSelect = useCallback(
        (name: string) => {
            setSelectedTheme(name);
        },
        [setSelectedTheme]
    );

    return (
        <PopoverProvider
            ariaLabel="Switch theme"
            padding={0}
            popover={({onHide}) => (
                <ThemeList onSelect={handleSelect} onHide={onHide} themes={themes} />
            )}>
            <Button key={TOOL_ID} ariaLabel="Switch theme" variant="ghost" padding="small">
                <MirrorIcon />
            </Button>
        </PopoverProvider>
    );
});
