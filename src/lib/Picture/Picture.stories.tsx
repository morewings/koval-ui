import type {Meta, StoryObj} from '@storybook/react-vite';
// import {fn} from 'storybook/test';

import {createImagePlaceholder} from '@/internal/image-placeholder';

import type {Props} from './Picture.tsx';
import {Picture} from './Picture.tsx';

const meta = {
    title: 'Embeds & IFrame/Picture',
    component: Picture,
    parameters: {
        layout: 'centered',
    },
    args: {},
    argTypes: {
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
        className: {
            table: {
                disable: true,
            },
        },
    },
} as Meta<typeof Picture>;

export default meta;
type Story = StoryObj<Props>;

export const Primary: Story = {
    name: 'Demo basic',
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createImagePlaceholder(300, 333),
        width: 300,
        height: 333,
        alt: 'Image description',
        sources: [
            {
                src: createImagePlaceholder(600, 666),
                mediaCondition: '(orientation: portrait)',
            },
        ],
    },
};

export const Responsive: Story = {
    parameters: {
        layout: 'fullscreen',
    },
    render: args => {
        return <Picture {...args} />;
    },
    args: {
        src: createImagePlaceholder(999, 666),
        width: 999,
        height: 666,
        alt: 'Image description',
    },
};
