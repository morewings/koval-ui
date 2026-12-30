import type {Meta, StoryObj} from '@storybook/react-vite';
import type {ComponentProps} from 'react';
import {Fragment} from 'react';
import {fn} from 'storybook/test';

import {Button} from '@/lib';
import {ButtonGroup} from '@/lib/ButtonGroup';
import {createImagePlaceholder} from '@/internal/image-placeholder';

import {Notification} from './Notification.tsx';
import {useNotificationState} from './useNotificationState.tsx';

const notificationIcon = createImagePlaceholder(33, 33, {text: 'K'});

const meta = {
    title: 'Components/Notification',
    component: Notification,
    parameters: {
        layout: 'centered',
    },
    args: {
        onToggle: fn(),
        onDenied: fn(),
    },
    argTypes: {
        onToggle: {
            table: {
                disable: true,
            },
        },
        onDenied: {
            table: {
                disable: true,
            },
        },
    },
} as Meta<typeof Notification>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
    name: 'Single',
    render: args => {
        const {openNotification, closeNotification} = useNotificationState('foo');
        return (
            <Fragment>
                <ButtonGroup layout="vertical">
                    <Button onClick={openNotification}>open notification</Button>
                    <Button onClick={closeNotification}>close notification</Button>
                </ButtonGroup>
                <Notification {...(args as ComponentProps<typeof Notification>)} />
            </Fragment>
        );
    },
    args: {
        requireInteraction: false,
        title: 'Foo notification',
        id: 'foo',
        body: 'Notification body',
        icon: notificationIcon,
    },
};

export const Multiple: Story = {
    render: args => {
        const {openNotification: openFoo, closeNotification: closeFoo} =
            useNotificationState('foo');
        const {openNotification: openBar, closeNotification: closeBar} =
            useNotificationState('bar');
        return (
            <Fragment>
                <ButtonGroup layout="vertical">
                    <Button onClick={openFoo}>open foo</Button>
                    <Button onClick={openBar}>open bar</Button>
                    <Button onClick={closeFoo}>close foo</Button>
                    <Button onClick={closeBar}>close bar</Button>
                </ButtonGroup>
                <Notification
                    {...args}
                    title="Foo notification"
                    id="foo"
                    body="Notification body"
                    icon={notificationIcon}
                />
                <Notification
                    {...args}
                    title="Bar notification"
                    id="bar"
                    body="Notification body"
                    icon={notificationIcon}
                />
            </Fragment>
        );
    },
    args: {
        requireInteraction: false,
    },
    argTypes: {
        body: {
            table: {
                disable: true,
            },
        },
        title: {
            table: {
                disable: true,
            },
        },
        id: {
            table: {
                disable: true,
            },
        },
        icon: {
            table: {
                disable: true,
            },
        },
    },
};
