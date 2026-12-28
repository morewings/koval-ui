import {beforeEach} from 'vitest';
import {page} from 'vitest/browser';
import {cleanup} from 'vitest-browser-react';

import '@/lib/CSS/styles.css';

import {render, renderHook} from './render.tsx';

page.extend({
    render,
    renderHook,
    [Symbol.for('vitest:component-cleanup')]: cleanup,
});

beforeEach(async () => {
    await cleanup();
});
