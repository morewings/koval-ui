import type {Meta, StoryObj} from '@storybook/react-vite';
import {fn} from 'storybook/test';
import {type ChangeEvent, useCallback, useState} from 'react';

import {validationControl} from '@/internal/inputs/storybook/validationControl.ts';
import {prefixControl} from '@/internal/inputs/storybook/prefixControl.ts';

import {Select} from './Select.tsx';

const meta = {
    title: 'Inputs/Select',
    component: Select,
    parameters: {
        layout: 'centered',
    },
    args: {
        onBlur: fn(),
        onFocus: fn(),
        onKeyDown: fn(),
        onKeyUp: fn(),
        required: false,
        multiple: false,
        size: 16,
    },
    argTypes: {
        value: {control: 'text'},
        defaultValue: {control: 'text'},
        onBlur: {
            table: {
                disable: true,
            },
        },
        onFocus: {
            table: {
                disable: true,
            },
        },
        autoComplete: {
            table: {
                disable: true,
            },
        },
        onKeyDown: {
            table: {
                disable: true,
            },
        },
        onKeyUp: {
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
        className: {
            table: {
                disable: true,
            },
        },
        name: {
            table: {
                disable: true,
            },
        },
        autoFocus: {
            table: {
                disable: true,
            },
        },
        form: {
            table: {
                disable: true,
            },
        },
        onChange: {
            table: {
                disable: true,
            },
        },
        revalidateOnFormChange: {
            table: {
                disable: true,
            },
        },
        validation: validationControl,
        prefix: prefixControl,
    },
} as Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
    name: 'Non-controlled',
    render: args => {
        return (
            <Select {...args}>
                <option value="foo">Option 1</option>
                <option value="Option 2">Option 2</option>
                <option value="Option 3">Option 3</option>
                <option value="Option 4">Option 4</option>
                <option value="Option 5">Option 5</option>
                <option value="Option long">Option that has too long of a value to fit</option>
            </Select>
        );
    },
    args: {
        defaultValue: 'Option 5',
    },
    argTypes: {
        value: {
            table: {
                disable: true,
            },
        },
    },
};

export const Controlled: Story = {
    render: args => {
        const [value, setValue] = useState(args.value);
        const handleChange = useCallback(
            (event: ChangeEvent<HTMLSelectElement>) => {
                console.log('Value captured:', event.target.value);
                setValue(event.target.value);
            },
            [setValue]
        );
        return (
            <Select {...args} onChange={handleChange} value={value}>
                <option value="foo">Option 1</option>
                <option value="Option 2">Option 2</option>
                <option value="Option 3">Option 3</option>
                <option value="Option 4">Option 4</option>
                <option value="Option 5">Option 5</option>
                <option value="Option long">Option that has too long of a value to fit</option>
            </Select>
        );
    },
};

Controlled.args = {
    value: 'Option 2',
};

Controlled.argTypes = {
    value: {
        table: {
            disable: true,
        },
    },
};

Controlled.parameters = {
    docs: {
        source: {
            language: 'tsx',
            type: 'code',
        },
    },
};

export const Grouped: Story = {
    name: 'Groups and disabled options',
    render: args => {
        return (
            <Select {...args}>
                <optgroup label="Ukraine">
                    <option value="kyiv">Kyiv</option>
                    <option value="lviv">Lviv</option>
                    <option value="odesa" disabled>
                        Odesa (unavailable)
                    </option>
                </optgroup>
                <optgroup label="Europe">
                    <option value="warsaw">Warsaw</option>
                    <option value="prague">Prague</option>
                    <option value="vienna">Vienna</option>
                </optgroup>
            </Select>
        );
    },
    args: {
        defaultValue: 'kyiv',
    },
    argTypes: {
        value: {
            table: {
                disable: true,
            },
        },
    },
};
