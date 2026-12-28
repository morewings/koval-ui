import {describe, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';

import {CloudUpload, IconFile} from '@/internal/Icons';
import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {Button} from './Button.tsx';

describe('Button', () => {
    libraryAPITestCase(Button, 'Button', {
        defaultProps: {children: 'Action'},
    });

    test('renders children with default type="button"', async () => {
        const {getByRole} = await page.render(<Button>Save changes</Button>);
        const button = getByRole('button', {name: 'Save changes'});
        await expect.element(button).toBeVisible();
        await expect.element(button).toHaveAttribute('type', 'button');
    });

    test('renders prefix and suffix icon components', async () => {
        const {container} = await page.render(
            <Button prefix={IconFile} suffix={CloudUpload}>
                Upload
            </Button>
        );
        expect(container.querySelectorAll('svg').length).toBe(2);
    });

    test('fires onClick when enabled and blocks interaction when disabled', async () => {
        const handleClick = vi.fn();
        const {getByRole, rerender} = await page.render(
            <Button onClick={handleClick}>Submit</Button>
        );

        const button = getByRole('button', {name: 'Submit'});
        await userEvent.click(button);
        expect(handleClick).toHaveBeenCalledTimes(1);

        await rerender(
            <Button onClick={handleClick} disabled>
                Submit
            </Button>
        );
        await expect.element(button).toBeDisabled();
    });
});
