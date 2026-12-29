---
name: create-component
description: >-
  Scaffold and implement a new Koval UI React component (or sub-component in a
  multi-component module) under src/lib/ following Koval UI's TypeScript, CSS
  Modules, internal hooks/icons, SSR, and packaging conventions. Use when adding
  a new component or extending an existing component family.
---

# Create a Koval UI Component

Follow this workflow when adding a new component under `src/lib/<ComponentName>/` (or a new sub-component inside a multi-component directory such as `Text/`, `Number/`, `Name/`, `Layout/`, `Skeleton/`, or `Navigation/`).

> **Rule #1 (Git)**: Never stage or commit generated files (`git add`, `git commit`, etc. are forbidden).
>
> **Theme Guardrail**: Consume existing `--kg-*` variables from `src/lib/Theme/theme.ts`. If a token appears missing or any theme/color/token decision is unclear, **never guess or hardcode values—activate `manage-themes` and ask the user first**.
>
> **Strict Browser Policy (Local Chrome via Chrome MCP ONLY)**: When visually previewing or debugging the new component in a browser, **always use the local Google Chrome browser via Chrome MCP** (see `storybook-workbench`). Never use Playwright scripts, Puppeteer, webview browsers, or any other browser alternative.

## 1. Select the Matching Component Archetype

Inspect the closest reference component and reuse existing primitives from [internal-primitives.md](./references/internal-primitives.md) before writing custom hooks, icons, or utilities. When checking published Koval UI API conventions or related component guides on `koval.support` (such as `/docs/component-api`, `/docs/inputs`, or `/docs/floating`), load the MCP server's built-in `docs-research` skill first (`docs_fetch("skill://docs-research/SKILL.md")` or `resources/read`) so you search via `docs_search`, fetch full pages with `docs_fetch`, and cite exact URLs accurately:

1. **Presentational / Semantic Wrapper** (`src/lib/Button/`, `src/lib/Card/`, `src/lib/Figure/`, `src/lib/Progress/`):
   - Native HTML element wrapped in `forwardRef<HTMLElementType, Props>` with `DataAttributes & LibraryProps`.
2. **Form Input Control** (`src/lib/InputText/`, `src/lib/InputNumber/`, `src/lib/InputCheckbox/`, `src/lib/Select/`):
   - Intersect props with `NativePropsTextual` (or `NativePropsInteractive` / `NativePropsNumeric`), `CallbackPropsTextual` (or `CallbackPropsInteractive`), and `ValidationProps` from `@/internal/inputs`.
   - Wire `useInternalRef`, `useInternalId`, `useValidation`, `useExternalValidation`, `useRevalidateOnFormChange`, and validation icons (`@/internal/Icons`).
   - Import or follow `@/internal/inputs/stateSelectorsTextual.css` / `stateSelectorsInteractive.css` patterns, and showcase the new input inside `src/lib/Form/Form.stories.tsx` ("With all available inputs").
3. **Floating / Anchored Overlay** (`src/lib/Tooltip/`, `src/lib/Menu/`):
   - Position with `@floating-ui/react-dom`, render overlay through `@/internal/Portal`, and handle dismissal with `useDismiss` / `useOutsideClick` / `useFocusTrap`.
4. **Global Store-Driven Overlay** (`src/lib/Dialog/`, `src/lib/Drawer/`, `src/lib/Toast/`, `src/lib/Notification/`):
   - Build context + reducer with `createStoreProvider` (`@/internal/store/createStoreProvider.tsx`), expose a `use<ComponentName>State` hook, use `@/internal/Transitions` and `@/internal/Actions`, and **mount `<ComponentNameProvider>` inside `src/lib/Provider/Provider.tsx`**.
5. **Intl / Locale-Aware Formatter** (`src/lib/DateTime/`, `src/lib/Number/`, `src/lib/Name/`, `src/lib/Flag/`):
   - Use `useBrowserLocale` and ISO/unit types from `@/internal/locale`.
6. **Media or Virtualized Widget** (`src/lib/Audio/`, `src/lib/Video/`, `src/lib/VirtualList/`, `src/lib/DataTable/`):
   - Reuse `@/internal/MediaEmbeds` hooks (`usePlay`, `useSound`, `useTime`, `useLoadingState`) or `@tanstack/react-virtual` / `@tanstack/react-table`.

## 2. Implement Component Source Files in `src/lib/<ComponentName>/`

### `Types.ts` *(optional)*
- Extract shared `enum` constants (`Variants`, `Sizes`, `Modes`) or union types. Never use TypeScript `interface`—only `type` and `enum`.

### `<ComponentName>.module.css`
- Use `camelCase` class names (`localsConvention: 'camelCase'`).
- Declare local `--kebab-case` custom properties **first**, followed by standard CSS properties sorted **alphabetically** (or run `CI=true pnpm fix:style`).
- Consume `--kg-*` tokens (`--kg-color-do`, `--kg-background-000`, `--kg-size-unit`, `--kg-border-radius-300`, `--kg-time-xs`, etc.).
- Keep CSS nesting depth `<= 3`, compound selectors `<= 5`, and put spaces around `calc()` operators.
- Do **not** add `@layer`; `wrapInLayerPlugin.ts` wraps every `.module.css` file in `@layer koval-components` automatically.

### `<ComponentName>.tsx`
- Enforce 4-group import ordering with one empty line between groups:
  1. Node builtins
  2. External runtime packages (`react`, `classnames`, `@floating-ui/react-dom`) — never import `devDependencies` in `src/lib/` or `src/internal/`, and always separate `import type` from value imports!
  3. Internal `@/...` (`@/internal/LibraryAPI`, `@/internal/hooks/...`, `@/lib/...`)
  4. Relative (`./<ComponentName>.module.css`, `./Types.ts`)
- Format with 4 spaces, single quotes, semicolons, and **no bracket spacing** (`{foo}`).
- Prefer arrow functions (`const fn = (...) => ...`) over `function` declarations for components, hooks, and helpers; use callable `type` aliases for overloaded signatures.
- Define `export type Props = DataAttributes & LibraryProps & { ... };` with JSDoc comments on public props (consumed by Storybook `react-docgen-typescript`).
- Wrap DOM elements in `forwardRef<HTMLElementType, Props>(...)` and set `<ComponentName>.displayName = '<ComponentName>';`.
- **SSR safety (`eslint-plugin-ssr-friendly`)**: Never access `window`, `document`, `navigator`, or browser-only constructors during render or module evaluation; guard inside `useEffect`, `useSafeLayoutEffect`, event callbacks, or `isBrowser`.

### `index.ts` & Public Entry Export
1. Create `src/lib/<ComponentName>/index.ts` exporting the component, any public hooks/enums, and public prop/config types (`export type {Props as ComponentNameProps} from './ComponentName.tsx';`).
2. Re-export the public API from `src/lib/index.ts`.

## 3. Add Stories, MDX Docs, Tests & Verify (Companion Skills)

Complete the component by following these dedicated skills in order:

1. **Stories & MDX Docs**: Follow **`create-story`** to author `<ComponentName>.stories.tsx` and `<ComponentName>.mdx`.
2. **Browser Unit & Interaction Tests**: Follow **`write-tests`** to author `<ComponentName>.test.tsx` (including `libraryAPITestCase`) and optional story `play` functions.
3. **Live Visual Check in Local Chrome**: Follow **`storybook-workbench`** to inspect the component across themes and viewports in **local Chrome via Chrome MCP**.
4. **Full Verification Gate**: Follow **`verify-changes`** (`fix:code`, `fix:style`, `fix:mdx`, `lint:types`, `test`, `test:storybook`, `build`, `build:docs`).
