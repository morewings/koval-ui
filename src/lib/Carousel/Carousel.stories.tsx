import type {Meta, StoryObj} from '@storybook/react-vite';
import {fn} from 'storybook/test';

import {Picture} from '@/lib/Picture';
import {Figure} from '@/lib/Figure';
import {theme} from '@/lib/Theme';
import {createImagePlaceholder} from '@/internal/image-placeholder';

import type {Props} from './Carousel.tsx';
import {Carousel} from './Carousel.tsx';

const SLIDE_COLORS = [
    theme.colorDo,
    theme.colorRe,
    theme.colorMi,
    theme.colorFa,
    theme.colorSol,
    theme.colorLa,
];

const primarySlides = SLIDE_COLORS.map((bg, index) => {
    const label = `Slide #${index + 1}`;
    return {
        alt: label,
        src: createImagePlaceholder(666, 333, {bg, text: label}),
    };
});

const complexSlides = SLIDE_COLORS.map((bg, index) => {
    const label = `Slide #${index + 1}`;
    return {
        alt: label,
        caption: `Image #${index + 1}`,
        src: createImagePlaceholder(666, 360, {bg, text: label}),
    };
});

const meta = {
    title: 'Components/Carousel',
    component: Carousel,
    parameters: {
        layout: 'fullscreen',
    },
    args: {
        onRotate: fn(),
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
        onRotate: {
            table: {
                disable: true,
            },
        },
    },
} as Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<Props>;

export const Primary: Story = {
    name: 'Demo with images',
    render: args => {
        return (
            <Carousel {...args}>
                {primarySlides.map(({src, alt}) => (
                    <Picture key={alt} src={src} width={666} height={333} alt={alt} />
                ))}
            </Carousel>
        );
    },
    args: {
        width: 666,
        height: 333,
        defaultVisible: 0,
        showDots: true,
        showArrows: true,
    },
};

export const ComplexContent: Story = {
    name: 'Demo with complex content',
    render: args => {
        return (
            <Carousel {...args}>
                {complexSlides.map(({src, caption, alt}) => (
                    <Figure key={alt} caption={caption}>
                        <Picture src={src} width={666} height={360} alt={alt} />
                    </Figure>
                ))}
            </Carousel>
        );
    },
    args: {
        width: 666,
        height: 420,
        defaultVisible: 0,
        showDots: true,
        showArrows: true,
    },
};
