import {createRef} from 'react';
import {describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {Iframe} from './Iframe.tsx';

describe('Iframe', () => {
    libraryAPITestCase(Iframe, 'Iframe', {
        defaultProps: {
            srcDoc: '<p>Hello</p>',
            width: 320,
            height: 180,
            title: 'Frame',
        },
    });

    test('forwards ref to HTMLIFrameElement', async () => {
        const ref = createRef<HTMLIFrameElement>();
        await page.render(<Iframe ref={ref} srcDoc="<p>Ref</p>" width={320} height={180} />);
        expect(ref.current).toBeInstanceOf(HTMLIFrameElement);
    });

    test('renders sandbox, allow permissions, and children fallback inside iframe', async () => {
        const {container} = await page.render(
            <Iframe
                srcDoc="<p>Embedded</p>"
                width={320}
                height={180}
                title="Permissions frame"
                sandboxConfig={{'allow-scripts': true, 'allow-forms': false}}
                permissionsConfig={{autoplay: true, camera: ['self']}}>
                Fallback content
            </Iframe>
        );
        const iframe = container.querySelector('iframe')!;

        expect(iframe.getAttribute('sandbox')).toBe('allow-scripts');
        expect(iframe.getAttribute('allow')).toContain('autoplay');
        expect(iframe.getAttribute('allow')).toContain("camera 'self'");
        expect(iframe.textContent).toBe('Fallback content');
    });

    test('clears loader on load and resets loader when srcDoc changes', async () => {
        const onLoad = vi.fn();
        const {container, rerender} = await page.render(
            <Iframe
                srcDoc="<p>First</p>"
                width={320}
                height={180}
                title="Reload frame"
                onLoad={onLoad}
            />
        );

        await expect.poll(() => onLoad).toHaveBeenCalledTimes(1);
        await expect.poll(() => container.querySelector('[class*="loader"]')).toBeNull();

        await rerender(
            <Iframe
                srcDoc="<p>Second</p>"
                width={320}
                height={180}
                title="Reload frame"
                onLoad={onLoad}
            />
        );
        await expect.poll(() => onLoad).toHaveBeenCalledTimes(2);
        await expect.poll(() => container.querySelector('[class*="loader"]')).toBeNull();
    });
});
