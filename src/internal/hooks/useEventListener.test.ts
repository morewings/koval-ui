import {describe, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';

import {EventType, useEventListener} from './useEventListener.ts';

describe('useEventListener', () => {
    test('subscribes to window events by default and cleans up on unmount', async () => {
        const handler = vi.fn();
        const {unmount} = await page.renderHook(() => useEventListener(EventType.keydown, handler));

        const event = new KeyboardEvent('keydown', {key: 'Enter'});
        window.dispatchEvent(event);
        expect(handler).toHaveBeenCalledTimes(1);
        expect(handler).toHaveBeenCalledWith(event);

        await unmount();
        window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter'}));
        expect(handler).toHaveBeenCalledTimes(1);
    });

    test('subscribes to a provided HTMLElement instead of window', async () => {
        const handler = vi.fn();
        const element = document.createElement('div');
        document.body.appendChild(element);

        const {unmount} = await page.renderHook(() =>
            useEventListener(EventType.mousedown, handler, element)
        );

        window.dispatchEvent(new MouseEvent('mousedown'));
        expect(handler).not.toHaveBeenCalled();

        const mouseEvent = new MouseEvent('mousedown', {bubbles: false});
        element.dispatchEvent(mouseEvent);
        expect(handler).toHaveBeenCalledTimes(1);
        expect(handler).toHaveBeenCalledWith(mouseEvent);

        await unmount();
        element.remove();
    });

    test('invokes the latest callback without re-subscribing', async () => {
        const firstHandler = vi.fn();
        const secondHandler = vi.fn();
        const addSpy = vi.spyOn(window, 'addEventListener');
        const removeSpy = vi.spyOn(window, 'removeEventListener');

        const {rerender, unmount} = await page.renderHook(
            (cb: (event: KeyboardEvent) => void = firstHandler) =>
                useEventListener(EventType.keydown, cb),
            {initialProps: firstHandler}
        );

        const initialAdds = addSpy.mock.calls.filter(([type]) => type === 'keydown').length;

        await rerender(secondHandler);

        const afterRerenderAdds = addSpy.mock.calls.filter(([type]) => type === 'keydown').length;
        expect(afterRerenderAdds).toBe(initialAdds);

        window.dispatchEvent(new KeyboardEvent('keydown', {key: 'a'}));
        expect(firstHandler).not.toHaveBeenCalled();
        expect(secondHandler).toHaveBeenCalledTimes(1);

        await unmount();
        expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));

        addSpy.mockRestore();
        removeSpy.mockRestore();
    });

    test('re-subscribes when eventType changes', async () => {
        const handler = vi.fn();
        const {rerender} = await page.renderHook(
            (type: keyof typeof EventType = EventType.keydown) => useEventListener(type, handler),
            {initialProps: EventType.keydown}
        );

        window.dispatchEvent(new KeyboardEvent('keydown', {key: 'x'}));
        expect(handler).toHaveBeenCalledTimes(1);

        await rerender(EventType.resize);

        window.dispatchEvent(new KeyboardEvent('keydown', {key: 'x'}));
        expect(handler).toHaveBeenCalledTimes(1);

        window.dispatchEvent(new Event('resize'));
        expect(handler).toHaveBeenCalledTimes(2);
    });
});
