import type {FC} from 'react';
// @ts-expect-error TODO: maybe fix later
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import React from 'react';
import {ActionList, EmptyTabContent} from 'storybook/internal/components';

import type {ThemeConfigType} from '../types';
import {useGlobalThemesManager} from '../useGlobalThemes';
import {Color} from './Color';

export const ThemeList: FC<{
    themes?: ThemeConfigType[];
    onSelect: (name: string) => void;
    onHide?: () => void;
}> = ({themes, onSelect, onHide}) => {
    const {selectedTheme} = useGlobalThemesManager();
    const hasConfig = Boolean(themes) && Array.isArray(themes) && Boolean(selectedTheme);
    return hasConfig ? (
        <ActionList>
            {themes.map(({name, color}) => {
                return (
                    <ActionList.Item key={name} active={selectedTheme === name}>
                        <ActionList.Action
                            ariaLabel={false}
                            onClick={() => {
                                if (selectedTheme !== name) {
                                    onSelect(name);
                                }
                                onHide?.();
                            }}>
                            <ActionList.Text>{name}</ActionList.Text>
                            <Color colorName={color} />
                        </ActionList.Action>
                    </ActionList.Item>
                );
            })}
        </ActionList>
    ) : (
        <EmptyTabContent
            title="Missing theme config"
            description="Add themes list and selected theme to .storybook/preview.tsx"
        />
    );
};
