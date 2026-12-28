---
name: create-component
description: >-
  Scaffold and implement a new Koval UI React component under src/lib/ following
  the project's TypeScript, CSS Modules, theme token, SSR, Storybook 10, and
  Vitest browser-mode conventions. Use when creating a new component or adding
  missing stories, MDX docs, or tests to an existing component.
---

# Create a Koval UI Component

Follow this checklist when adding a new component under `src/lib/<ComponentName>/`.

> **Reminder (Rule #1)**: Never stage or commit generated files (`git add`, `git commit`, etc. are forbidden).

## 1. Pick the Right Reference Pattern

Before writing code, inspect an existing sibling component matching the category:

- **Action / Presentational DOM wrapper**: `src/lib/Button/` or `src/lib/Card/`
- **Textual or validated form input**: `src/lib/InputText/` (uses `@/internal/inputs` validation hooks & prop types)
- **Floating / positioned UI**: `src/lib/Tooltip/` or `src/lib/Select/` (uses `@floating-ui/react-dom` and `@/internal/Portal`)
- **Global state / imperative overlay**: `src/lib/Dialog/`, `src/lib/Toast/`, or `src/lib/Drawer/` (uses `@/internal/store/createStoreProvider.tsx` and must be wired into `src/lib/Provider/Provider.tsx` if global)

## 2. Create Component Files in `src/lib/<ComponentName>/`

### `Types.ts` *(optional)*
Extract shared `enum` constants (e.g., `Variants`, `Sizes`) or complex union types here. Never use TypeScript `interface` — only `type` and `enum`.

### `<ComponentName>.module.css`
- Use `camelCase` class names (`localsConvention: 'camelCase'`).
- Place local `--kebab-case` CSS custom properties **before** standard CSS properties, and keep standard CSS properties sorted **alphabetically** (or run `CI=true pnpm fix:style` afterwards).
- Use `--kg-*` theme variables from `src/lib/Theme/theme.ts` (`--kg-color-do`, `--kg-background-000`, `--kg-size-unit`, `--kg-border-radius-300`, `--kg-time-xs`, etc.).
- Keep CSS nesting depth `<= 3` and compound selectors `<= 5`. Put spaces around `calc()` operators.
- Do **not** wrap rules in `@layer`; `wrapInLayerPlugin.ts` wraps `.module.css` files in `@layer koval-components` automatically.

### `<ComponentName>.tsx`
- Enforce 4-group import ordering with one blank line between groups:
  1. Node builtins
  2. External packages (`react`, `classnames`) — keep `import type {...}` separate from runtime imports!
  3. Internal `@/...` (`import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';`)
  4. Relative (`./<ComponentName>.module.css`, `./Types.ts`)
- Format with 4-space indent, single quotes, semicolons, and **no bracket spacing** (`{foo}`, not `{ foo }`).
- Define props as `export type Props = DataAttributes & LibraryProps & { ... };`.
- Wrap DOM elements with `forwardRef<HTMLElementType, Props>(...)` and set `<ComponentName>.displayName = '<ComponentName>';`.
- Guard any browser-only globals (`window`, `document`, `navigator`) inside `useEffect`, `useSafeLayoutEffect`, event callbacks, or `isBrowser` checks (`eslint-plugin-ssr-friendly`).

### `<ComponentName>.stories.tsx`
- Use Storybook 10 CSF3 with `@storybook/react-vite` and `storybook/test`:
  ```tsx
  import type {Meta, StoryObj} from '@storybook/react-vite';
  import {fn} from 'storybook/test';
  ```
- Place the story `title` under one of the top-level categories configured in `.storybook/preview.tsx`: `Layout/...`, `Inputs/...`, `Typography/...`, `Embeds & IFrame/...`, or `Components/...`.
- Hide base/noise props (`className`, `id`, `role`, event callbacks) from the controls table via `argTypes: {className: {table: {disable: true}}}` when matching sibling stories.

### `<ComponentName>.mdx`
- Document imports, description, `<Primary />`, and `<ArgTypes of={ComponentName} />` using `@storybook/addon-docs/blocks` (see `src/lib/Button/Button.mdx`). Ensure the `<Meta title="..." />` matches the intended Storybook sidebar section.

### `<ComponentName>.test.tsx`
- Write Vitest browser-mode tests using `vitest` and `vitest-browser-react` (runs in headless Chromium via Playwright):
  ```tsx
  import {describe, expect, test} from 'vitest';
  import {render} from 'vitest-browser-react';

  import {Provider} from '@/lib/Provider';

  import {ComponentName} from './ComponentName.tsx';

  describe('ComponentName', () => {
      test('renders children', async () => {
          const {getByText} = await render(
              <Provider>
                  <ComponentName>Hello</ComponentName>
              </Provider>
          );
          await expect.element(getByText('Hello')).toBeInTheDocument();
      });
  });
  ```

### `index.ts` & Public Export
1. In `src/lib/<ComponentName>/index.ts`:
   ```ts
   export {ComponentName} from './ComponentName.tsx';
   export type {Props as ComponentNameProps} from './ComponentName.tsx';
   ```
2. Export the component (and any public types/hooks) from `src/lib/index.ts`.

## 3. Validate Everything

Run the verification suite and fix any reported issues (add `--config.verify-deps-before-run=false` after `pnpm` when running inside a sandbox):

```bash
CI=true pnpm fix:code && CI=true pnpm fix:style && CI=true pnpm fix:mdx
CI=true pnpm lint:types && CI=true pnpm test && CI=true pnpm build
```
