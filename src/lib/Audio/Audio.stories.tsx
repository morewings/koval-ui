import type {Meta, StoryObj} from '@storybook/react-vite';
import {fn} from 'storybook/test';

import type {Props} from './Audio.tsx';
import {Audio} from './Audio.tsx';
import audioFile from './sample.mp3';
import posterFile from './poster.jpeg';

const meta = {
    title: 'Embeds & IFrame/Audio',
    component: Audio,
    parameters: {
        // layout: 'centered',
        layout: 'fullscreen',
    },
    args: {
        title: 'Sons of AI - Koval Revolution',
        onReady: fn(),
        onError: fn(),
        onPlay: fn(),
        onPause: fn(),
    },
    argTypes: {
        className: {
            table: {
                disable: true,
            },
        },
        id: {
            table: {
                disable: true,
            },
        },
        role: {
            table: {
                disable: true,
            },
        },
        src: {
            control: false,
        },
        sources: {
            control: false,
        },
        onReady: {
            table: {
                disable: true,
            },
        },
        onError: {
            table: {
                disable: true,
            },
        },
        onPause: {
            table: {
                disable: true,
            },
        },
        onPlay: {
            table: {
                disable: true,
            },
        },
        poster: {
            options: ['noPoster', 'withPoster'], // An array of serializable values
            mapping: {
                noPoster: undefined,
                withPoster: posterFile,
            },
            control: {
                type: 'radio',
                labels: {
                    noPoster: 'No poster',
                    withPoster: 'With poster',
                },
            },
        },
    },
} as Meta<typeof Audio>;

export default meta;
type Story = StoryObj<Props>;

export const Primary: Story = {
    name: 'With src',
    render: (args: Props) => {
        return <Audio {...args} />;
    },
    args: {
        src: audioFile,
    },
};

export const SrcList: Story = {
    name: 'With sources list',
    render: (args: Props) => {
        return <Audio {...args} />;
    },
    args: {
        sources: [
            {
                src: audioFile,
                type: 'audio/mpeg',
            },
        ],
    },
};
