import type {StorybookConfig} from '@storybook/react-vite';
import {withoutVitePlugins} from '@storybook/builder-vite';

const config: StorybookConfig = {
    stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],

    addons: [
        '@storybook/addon-links',
        '@storybook/addon-docs',
        '@storybook/addon-mcp',
        '@storybook/addon-vitest',
    ],

    framework: {
        name: '@storybook/react-vite',
        options: {},
    },

    docs: {},

    core: {
        disableTelemetry: true,
    },

    typescript: {
        reactDocgen: 'react-docgen-typescript',
    },

    async viteFinal(config) {
        return {
            ...config,
            plugins: await withoutVitePlugins(config.plugins, ['vite:dts']),
        };
    },

    staticDirs: ['../public'],
    storySorts: [
        {
            method: 'alphabetical',
            order: [
                'Intro',
                'Theme',
                'Layout',
                ['Description'],
                'Inputs',
                ['Description'],
                'Typography',
                ['Description'],
                'Embeds & IFrame',
                ['Description'],
                'Components',
                ['Description'],
            ],
        },
    ],
};

export default config;
