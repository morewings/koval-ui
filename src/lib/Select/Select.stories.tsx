import type {Meta, StoryObj} from '@storybook/react-vite';
import {expect, fn} from 'storybook/test';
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

const isSelectOpen = (select: HTMLSelectElement) => {
    try {
        return select.matches(':open');
    } catch {
        return false;
    }
};

const openSelect: Story['play'] = async ({args, canvas, userEvent}) => {
    if (args.multiple) {
        return;
    }
    const select = canvas.getByRole('combobox') as HTMLSelectElement;
    await userEvent.click(select);
    await expect(select).toHaveFocus();
    if (!isSelectOpen(select) && typeof select.showPicker === 'function') {
        try {
            select.showPicker();
        } catch {
            // HTMLSelectElement.showPicker() requires transient user activation
            // in environments dispatching only synthetic events (e.g. headless Vitest).
        }
    }
};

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
    play: openSelect,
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
    args: {
        value: 'Option 2',
    },
    argTypes: {
        value: {
            table: {
                disable: true,
            },
        },
    },
    parameters: {
        docs: {
            source: {
                language: 'tsx',
                type: 'code',
            },
        },
    },
    play: openSelect,
};

export const Grouped: Story = {
    name: 'Groups and disabled options',
    render: args => {
        return (
            <Select {...args}>
                <optgroup label="Sour Route">
                    <option value="royal-hawaiian">Royal Hawaiian</option>
                    <option value="miami-peach">Miami Peach</option>
                    <option value="guadelupe" disabled>
                        Guadelupe (unavailable)
                    </option>
                </optgroup>
                <optgroup label="Highball Route">
                    <option value="rosarita">Rosarita</option>
                    <option value="morning-glory">Morning Glory</option>
                    <option value="sherry-cobbler">Sherry Cobbler</option>
                </optgroup>
            </Select>
        );
    },
    args: {
        defaultValue: 'royal-hawaiian',
    },
    argTypes: {
        value: {
            table: {
                disable: true,
            },
        },
    },
    play: openSelect,
};
