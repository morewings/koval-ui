---
name: verify-changes
description: >-
  Run Koval UI's full verification pipeline (TypeScript typecheck, ESLint,
  Stylelint, MDX formatting, theme CSS sync, Vitest browser unit & Storybook
  tests, Vite library build, and Storybook docs build). Use after modifying
  components, styles, themes, stories, tests, or build configs.
---

# Verify Koval UI Changes

Use this workflow to validate changes against all local pre-commit checks and GitHub Actions CI pipelines (`.github/workflows/pull-request-jobs.yml`, `.github/workflows/unit-tests.yml`, and `.github/workflows/visual-testing.yml`).

> **Rule #1 (Git)**: Only use read-only git commands (`git status`, `git diff`) to inspect your work. Never run `git add`, `git commit`, or any other git write command.
>
> **Strict Browser Policy (Local Chrome via Chrome MCP ONLY)**: For any interactive visual check in a browser, **always use the local Google Chrome browser via Chrome MCP** (never Playwright scripts, Puppeteer, webview browsers, or other browser alternatives).
>
> **Sandbox Tip (`pnpm` v11+/v12+)**: Inside a sandbox where `~/Library/pnpm/store` is inaccessible, pass `--config.verify-deps-before-run=false` **only** to sandboxed `pnpm` scripts (e.g., `CI=true pnpm --config.verify-deps-before-run=false lint:types`) so `pnpm` does not attempt to recreate `node_modules`. Do **not** add `CI=true` or `--config.verify-deps-before-run=false` to unsandboxed Vitest commands.

## 1. Static Analysis & Formatting Checks

Run TypeScript, ESLint (`src` and `.storybook`), and Stylelint (`./src/**/*.css`):

```bash
CI=true pnpm lint:types && CI=true pnpm lint:code && CI=true pnpm lint:style
```

- **Auto-fix JS/TS formatting & import order**: `CI=true pnpm fix:code`
- **Auto-fix CSS property alphabetical ordering**: `CI=true pnpm fix:style`
- **Format & verify MDX docs** (mandatory whenever `*.mdx` files were touched): `CI=true pnpm fix:mdx`

> Note: PR CI does not run `tsc --noEmit` directly on `*.test.tsx` / `*.stories.tsx`, so passing `CI=true pnpm lint:types` and `CI=true pnpm fix:mdx` locally is essential.

## 2. Theme Placeholder Sync (If Theme Changed)

If `src/lib/Theme/theme.ts` was modified (only after explicit user confirmation per `manage-themes`), regenerate `src/lib/Theme/theme-placeholder.css`:

```bash
CI=true pnpm convert:theme
```

## 3. Vitest Browser Tests (`unit` & `storybook`)

> Note: Vitest browser mode binds a local HTTP port; if running inside a network-restricted sandbox produces `ERR_ACCESS_DENIED`, execute only the test command outside the sandbox. Omit `CI=true` and `--config.verify-deps-before-run=false`, keep Vitest standalone (no `&&` chaining), prefer `package.json` scripts (`pnpm test`, `pnpm test:storybook`, `pnpm test:coverage`), and use `pnpm vitest run --config=vitest.config.ts ...` for targeted file runs.

- **Run all unit tests**:
  ```bash
  pnpm test
  ```
- **Run a single unit test file**:
  ```bash
  pnpm vitest run --config=vitest.config.ts --project=unit src/lib/<Component>/<Component>.test.tsx
  ```
- **Run Storybook story tests** (when stories, decorators, or interactive UI behavior changed):
  ```bash
  pnpm test:storybook
  ```
- **Run combined `unit` + `storybook` tests with merged V8 coverage** (matches PR CI in `.github/workflows/unit-tests.yml`, writing reports to `coverage/`):
  ```bash
  pnpm test:coverage
  ```

## 4. Production Library & Storybook Docs Builds

1. **Library bundle & `.d.ts` rollup** (verifies ESM/CJS output, Rollup externalization, `'use client';` banners, PostCSS `@layer` wrapping, and rolled-up `.d.ts` generation):
   ```bash
   CI=true pnpm build
   ```
   *(Note: `dist/` is gitignored, so `pnpm build` will not dirty `git status`.)*
2. **Storybook static docs build** (run whenever `.storybook/*`, `src/storybook-pages/*`, `*.mdx`, or `*.stories.tsx` changed to verify MDX compilation and `react-docgen-typescript`):
   ```bash
   CI=true pnpm build:docs
   ```

## 5. Final Read-Only Git Check

Confirm only intended files were modified or created:

```bash
git status -s
```
