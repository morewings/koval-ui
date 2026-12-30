# AGENTS.md — AI Agent Instructions for Koval UI

This file is the single source of truth for AI coding agents working in the **Koval UI** (`koval-ui`) repository.

---

## 1. CRITICAL RULE #1: Git Policy — NEVER Commit or Mutate Git State

> **NEVER commit anything or execute write git operations.** All commits, staging, branch management, and releases are performed manually by the maintainer.

- **Allowed (Read-Only Git Operations ONLY)**:
  - `git status`, `git diff`, `git log`, `git show`, `git blame`, `git ls-files`, `git rev-parse`, `git describe`, `git remote -v`, and read-only branch listing (`git branch`, `git branch -a`, `git branch -r`, `git branch --show-current`).
- **Strictly Forbidden (Write / Mutating Git Operations)**:
  - `git commit`, `git add`, `git push`, `git pull`, `git fetch`, `git merge`, `git rebase`, `git cherry-pick`, `git reset`, `git revert`, `git checkout`, `git switch`, `git restore`, `git clean`, `git stash`, `git tag`, `git rm`, `git mv`, `git am`, `git apply`, `git notes`, `git worktree`, branch mutations (`git branch -d/-D/-m/-M/-c/-C`), or direct edits inside `.git/`.

---

## 2. Overview & Tech Stack

**Koval UI** is a minimalistic, browser-first React component library built on native HTML/DOM APIs for high performance, accessibility, and minimal JavaScript bundle size.

- **Node & Package Manager**: Node.js `24.18.0` (`.nvmrc`), `pnpm` (`pnpm-lock.yaml`).
- **Framework & Runtime**: React `>=18.3.1` (`peerDependencies`). Distributed as ESM (`dist/index.js`) and CommonJS (`dist/index.cjs`) with `preserveModules: true` and `'use client';` Rollup banners for Next.js App Router / SSR compatibility.
- **Language**: TypeScript `5.9+` (`strict: true`, `noUnusedLocals`, `noUnusedParameters`, `allowImportingTsExtensions: true`, path alias `@/*` -> `./src/*` via `alias-kitchen`).
- **Build & Bundling**: Vite `8.1+` (`vite.config.ts`), `vite-plugin-dts` (rolled-up declarations excluding `*.stories.*`), `vite-plugin-svgr` (`**/*.svg?react`), `@yelo/rollup-node-external`.
- **Styling & Theming**:
  - CSS Modules (`*.module.css`) with `localsConvention: 'camelCase'`.
  - PostCSS (`postcss-preset-env` stage 1 preserving `@layer` and `all`) + `wrapInLayerPlugin.ts`, which automatically wraps every `.module.css` file in `@layer koval-components` after declaring `@layer koval-reset, koval-components`.
  - Scoped CSS reset in `src/lib/CSS/styles.css` inside `@layer koval-reset` targeting `:where(.koval-provider)`.
  - Dynamic CSS custom properties (`--kg-*`) managed via `css-vars-hook` (`RootThemeProvider` in `src/lib/Provider/Provider.tsx`) and `convertThemeVarName.ts`. Built-in themes: `themePodil` (default), `themeDnipro`, `themeDovzhenko`. Default font: `@fontsource-variable/rubik` (`Rubik Variable`).
- **Documentation & Workbench**: Storybook `10.6` (`@storybook/react-vite`) with `@storybook/addon-docs`, `@storybook/addon-links`, `@storybook/addon-mcp`, and `@storybook/addon-vitest`.
- **Testing**: Vitest `4.1+` (`vitest.config.ts`) running in **Playwright Chromium browser mode** (`@vitest/browser-playwright`, `vitest-browser-react`) across two projects: `unit` and `storybook`.

---

## 3. Directory Layout & Module Boundaries

```text
koval-ui/
├── src/
│   ├── lib/                  # Public components, hooks, themes, and CSS reset
│   │   └── index.ts          # Public library entry point (all public exports go here)
│   ├── internal/             # Private library internals (not exported directly to consumers)
│   │   ├── Actions/          # Shared action buttons & action tree primitives
│   │   ├── hooks/            # SSR-safe hooks (useInternalId, useInternalRef, useSafeLayoutEffect, etc.)
│   │   ├── Icons/            # Internal SVG icon components (*.svg?react)
│   │   ├── image-placeholder/# Deterministic canvas placeholder images for stories (createImagePlaceholder)
│   │   ├── inputs/           # Shared input prop types, validation hooks, and CSS state selectors
│   │   ├── LibraryAPI/       # Base component prop types (LibraryProps, DataAttributes)
│   │   ├── locale/           # Intl, locale, currency, country, and unit utilities
│   │   ├── MediaEmbeds/      # Audio/Video playback, time, and sound hooks
│   │   ├── Portal/           # Portal wrapper for floating/overlay UI
│   │   ├── store/            # Lightweight React context store factory (createStoreProvider)
│   │   ├── Transitions/      # CSS slide/transition components
│   │   └── utils/            # Pure utilities (convertThemeVarName, isBrowser, get, set, etc.)
│   ├── storybook-pages/      # Top-level Storybook MDX documentation pages
│   ├── env/                  # Local dev app & Storybook theme switcher (FORBIDDEN in src/lib/)
│   └── main.tsx              # Local Vite playground entry point
├── .storybook/               # Storybook 10 configuration, preview decorators, and theme
├── .agents/                  # Workspace AI agent hooks and procedural skills
├── convertTheme.ts           # Generates src/lib/Theme/theme-placeholder.css from theme.ts
├── wrapInLayerPlugin.ts      # PostCSS plugin wrapping *.module.css in @layer koval-components
└── dist/                     # Compiled output (ignored in git; generated via pnpm build)
```

---

## 4. Essential Commands

> **Note for Sandboxed Agents (`pnpm` v11+/v12+)**: Pass `--config.verify-deps-before-run=false` (e.g., `CI=true pnpm --config.verify-deps-before-run=false lint:types`) **only** when running scripts inside an offline/filesystem sandbox. Otherwise `pnpm`'s `verifyDepsBeforeRun` check may try to recreate `node_modules` when `~/Library/pnpm/store` is outside the sandbox. If `pnpm-lock.yaml` changed, run `pnpm install` outside the sandbox first.
>
> **Vitest Command Prefix Rule**: Prefer `package.json` scripts (`pnpm test`, `pnpm test:storybook`, `pnpm test:coverage`) for full suites and `pnpm vitest run --config=vitest.config.ts ...` for targeted file runs or custom flags. Always omit `CI=true` and `--config.verify-deps-before-run=false` and run Vitest as a standalone command (no `&&` chaining) so global command-prefix auto-approval matches when running outside the sandbox for Playwright Chromium localhost access.

- **Type Check**: `CI=true pnpm lint:types` (`tsc --pretty --noEmit`)
- **Lint JS/TS**: `CI=true pnpm lint:code` (auto-fix: `CI=true pnpm fix:code`)
- **Lint CSS**: `CI=true pnpm lint:style` (auto-fix: `CI=true pnpm fix:style`)
- **Format MDX**: `CI=true pnpm fix:mdx` (`prettier ./src/**/*.mdx --write --check`)
- **Unit Tests**: `pnpm test` (`vitest run --project=unit` in headless Chromium)
- **Storybook Tests**: `pnpm test:storybook` (`vitest run --project=storybook`)
- **Combined Tests & Coverage**: `pnpm test:coverage` (`vitest run --coverage` across both `unit` and `storybook` projects, generating merged V8 coverage in `coverage/`)
- **Build Library**: `CI=true pnpm build` (cleans `dist/` and runs `vite build`)
- **Build Docs**: `CI=true pnpm build:docs` (`storybook build`)
- **Sync Theme CSS**: `CI=true pnpm convert:theme` (run whenever `src/lib/Theme/theme.ts` changes)
- **Dev Playground**: `pnpm dev`
- **Storybook Server**: `pnpm start:docs` (`http://localhost:6006`)

---

## 5. Coding Standards & Enforced Lint Rules

### Formatting (Prettier via ESLint & `.editorconfig`)
- **Indentation**: 4 spaces, LF line endings, 100-character max line length.
- **Prettier rules** (enforced as ESLint errors):
  - `semi: true`
  - `singleQuote: true` (double quotes in JSX attributes: `jsxSingleQuote: false`)
  - `trailingComma: 'es5'`
  - `bracketSpacing: false` — write `{foo}` and `import {Button} from './Button.tsx';` (**no spaces** inside braces)
  - `bracketSameLine: true`
  - `arrowParens: 'avoid'`

### TypeScript Conventions
- **Arrow functions**: Always prefer arrow functions (`export const useFoo = (...) => { ... };`) over `function` declarations for components, hooks, and helpers. For overloaded signatures, type the arrow function with a callable `type` alias rather than `function` overload declarations.
- **`type` over `interface`**: Always declare `type` aliases; `interface` is forbidden (`@typescript-eslint/consistent-type-definitions: ['error', 'type']`). `enum` is allowed for variant/size/mode constants.
- **Explicit `import type`**: Always separate type imports from value imports (`@typescript-eslint/consistent-type-imports: 'error'`).
- **Unused variables**: `noUnusedLocals` and `noUnusedParameters` are enforced. Prefix intentionally unused parameters or destructured variables with `_` (e.g., `_event`).
- **Empty functions**: Empty arrow functions `() => {}` are allowed for default callbacks; standard empty function declarations are forbidden.
- **React 18 & Hooks Compiler rules**: `eslint-plugin-react-hooks` v7 compiler rules are enabled (`set-state-in-effect`, `refs`, `use-memo`, etc.) while maintaining React `>=18.3.1` compatibility. Reuse `@/internal/hooks/useSyncedState.ts` instead of prop-syncing `useEffect` calls, and avoid React 19-only APIs.

### Import Ordering & Boundaries (`eslint.config.js`)
- Group imports in this exact order, separated by **one empty line** (`newlines-between: 'always'`):
  1. Built-in Node modules (`path`, `node:path`, `fs`)
  2. External packages (`react`, `classnames`, `@floating-ui/react-dom`, etc.)
  3. Internal `@/**` alias (`@/lib/...`, `@/internal/...`)
  4. Relative paths (`../`, `./`)
- **No circular imports**: `import-x/no-cycle` is an error.
- **Dependency boundaries**:
  - Non-test, non-story files in `src/lib/` and `src/internal/` **must not** import from `devDependencies` (`import-x/no-extraneous-dependencies`). Only `dependencies` and `peerDependencies` are allowed in runtime code.
  - Files in `src/lib/` **must not** import anything from `src/env/`.

### CSS & Styling Rules (`.stylelintrc`)
- Use CSS Modules (`<ComponentName>.module.css`) with `camelCase` class names in TypeScript (`classes.myButton`).
- **Property ordering**: Place CSS custom properties (`--my-var: ...;`) **first**, followed by standard CSS declarations sorted **alphabetically** (`order/order` + `order/properties-alphabetical-order`).
- **Custom properties**: Must be `kebab-case` (`custom-property-pattern`). Consume `--kg-*` theme tokens (defined in `src/lib/Theme/theme.ts`, where camelCase keys map to `--kg-<kebab-case>`) instead of hardcoded colors, font sizes, radii, shadows, transitions, or z-indices.
- **Nesting & Selectors**: Native CSS nesting (`&:hover`, `& .icon`) with max depth `3` and max `5` compound selectors. Do not use vendor prefixes. Always put spaces around `calc()` operators.
- **Cascade layers**: Do **not** manually add `@layer koval-components` to `.module.css` files; `wrapInLayerPlugin.ts` wraps them automatically.
- **Inline styles**: Avoid inline `style` props in library components except for runtime-calculated coordinates/dimensions (e.g., floating elements or virtualized lists).

### SSR & Next.js Compatibility (`eslint-plugin-ssr-friendly`)
- Do not access `window`, `document`, `navigator`, or browser-only constructors directly during component render or module evaluation.
- Guard DOM access inside `useEffect`, `useSafeLayoutEffect` (`@/internal/hooks/useSafeLayoutEffect.ts`), event callbacks, or `isBrowser` checks (`@/internal/utils/isBrowser.ts`).

---

## 6. Component Architecture, Testing & Storybook

Every public component under `src/lib/<ComponentName>/` follows a consistent structure:

- **`<ComponentName>.tsx`**:
  - Intersect `export type Props` with `DataAttributes & LibraryProps` from `@/internal/LibraryAPI` (and shared input types from `@/internal/inputs` for form controls).
  - Wrap DOM-forwarding components in `forwardRef<HTMLElementType, Props>(...)` and set `<ComponentName>.displayName = '<ComponentName>'`.
- **`<ComponentName>.module.css`**:
  - Scoped styles driven by `--kg-*` variables and local `--*` custom properties.
- **`<ComponentName>.stories.tsx`**:
  - Storybook 10 CSF3 format (`import type {Meta, StoryObj} from '@storybook/react-vite';` and `import {fn} from 'storybook/test';`).
  - Use `createImagePlaceholder` from `@/internal/image-placeholder` for placeholder images instead of external URLs (such as `picsum.photos`) so stories stay offline-safe and Chromatic-deterministic.
- **`<ComponentName>.mdx`**:
  - Storybook docs page using `@storybook/addon-docs/blocks` (`Meta`, `Markdown`, `Primary`, `ArgTypes`).
- **`<ComponentName>.test.tsx`**:
  - Vitest browser-mode tests using `vitest` and `page` / `userEvent` from `vitest/browser`.
  - Shared test setup (`src/internal/testUtils/setupVitest.tsx`, configured in `vitest.config.ts`) automatically loads `@/lib/CSS/styles.css` and wraps `page.render(...)` / `page.renderHook(...)` in `<Provider>`, so individual tests do not need to import `<Provider>` (import `render` from `@/internal/testUtils` only when passing `{theme}` or `{withoutProvider: true}`).
  - Note: `page.render(...)` is **async** (`const {getByRole} = await page.render(...)`); use `await expect.element(locator)...` assertions.
- **`Types.ts`** *(optional)*:
  - Extracted enums/types (e.g., `Variants`, `Sizes`) when shared across files.
- **`index.ts`**:
  - Re-exports the component and its public types (`export {ComponentName} from './ComponentName.tsx';`, `export type {Props as ComponentNameProps} from './ComponentName.tsx';`), and **must** be re-exported from `src/lib/index.ts`.

---

## 7. Browser Policy, MCP Servers, Theming Guardrail & Workspace Skills

- **Local Chrome via Chrome MCP ONLY**: For all live browser tasks (inspecting Storybook stories, switching themes/viewports, verifying visual layout, or debugging DOM/CSS/console), **always use the local Google Chrome browser via Chrome MCP**. Never use standalone Playwright scripts/CLIs, Puppeteer, built-in webview browsers, or any other browser alternative.
- **Koval UI Docs MCP (`koval-ui`)**: Configured at `.agents/plugins/koval-docs/mcp_config.json` (and `.mcp.json`) pointing to `https://koval.support/mcp` (Streamable HTTP). Exposes `docs_search`, `docs_fetch`, and the built-in **`docs-research` MCP skill** (`skill://docs-research/SKILL.md`, readable via `docs_fetch("skill://docs-research/SKILL.md")` or `resources/read`). Before answering or researching published Koval UI docs on `koval.support`, load `skill://docs-research/SKILL.md` and follow its workflow: search with specific keywords via `docs_search`, fetch full pages (or `#heading-id` sections) via `docs_fetch` instead of relying on snippets, and cite the exact `koval.support` URLs.
- **Theming — Always Ask, Never Guess**: Theming in Koval UI is active, ongoing work. Never invent, extrapolate, or guess `--kg-*` token names, colors, contrast pairings, preset overrides, or `PublicThemeType` exposure. Always ask the user for exact decisions before modifying theme context.
- **Granular Procedural Skills (`.agents/skills/`)**: Load the matching skill before starting work:
  - `create-component` — Scaffold/extend `src/lib/` components across all 6 archetypes + `src/internal/` primitives catalog.
  - `create-story` — Author Storybook 11 CSF3 `*.stories.tsx` and companion `*.mdx` pages using shared `@/internal` controls/mocks.
  - `storybook-workbench` — Run `pnpm start:docs`, use `@storybook/addon-mcp` (`/mcp`), inspect `/iframe.html` in local Chrome via Chrome MCP, and maintain `.storybook/*`.
  - `ui-review` — Create a curated Storybook 11 Review page (`npx storybook tools stories changed` + `review create`) grouping stories affected by UI/style/theme changes.
  - `write-tests` — Author `vitest-browser-react` unit tests (`libraryAPITestCase`, `<Provider>`, async validation, portals) and story `play` tests.
  - `manage-themes` — Clarify and apply theme token, preset (`Podil`/`Dnipro`/`Dovzhenko`), and `convert:theme` changes.
  - `verify-changes` — Execute full static analysis, MDX formatting, tests, `pnpm build`, and `pnpm build:docs` checks.
