---
name: verify-changes
description: >-
  Run Koval UI's full verification pipeline (TypeScript typecheck, ESLint,
  Stylelint, MDX formatting, theme CSS sync, Vitest Playwright browser tests,
  and Vite library build). Use after modifying components, styles, themes,
  stories, or build configs, or when diagnosing lint/test/build failures.
---

# Verify Koval UI Changes

Use this workflow to validate changes against all local pre-commit checks and GitHub Actions CI pipelines (`.github/workflows/pull-request-jobs.yml` and `.github/workflows/unit-tests.yml`).

> **Reminder (Rule #1)**: Only use read-only git commands (`git status`, `git diff`) to inspect your work. Never run `git add`, `git commit`, or other git write commands.
>
> **Sandbox Tip (`pnpm` v11+/v12+)**: Inside a sandbox where `~/Library/pnpm/store` is inaccessible, pass `--config.verify-deps-before-run=false` to `pnpm` scripts (e.g., `CI=true pnpm --config.verify-deps-before-run=false lint:types`) so `pnpm` does not attempt to recreate `node_modules`.

## 1. Static Analysis & Formatting Checks

Run TypeScript, ESLint (`src/**`), and Stylelint (`./src/**/*.css`):

```bash
CI=true pnpm lint:types && CI=true pnpm lint:code && CI=true pnpm lint:style
```

- **Auto-fix JS/TS formatting & import order**: `CI=true pnpm fix:code`
- **Auto-fix CSS property alphabetical ordering**: `CI=true pnpm fix:style`
- **Format & verify MDX docs** (run whenever `*.mdx` files were touched): `CI=true pnpm fix:mdx`

## 2. Theme Placeholder Sync (If Theme Changed)

If `src/lib/Theme/theme.ts` was modified, regenerate `src/lib/Theme/theme-placeholder.css` (CI runs this check on every PR):

```bash
CI=true pnpm convert:theme
```

## 3. Vitest Browser Tests (Playwright Chromium)

Koval UI runs tests in real headless Chromium via `@vitest/browser-playwright` (not `jsdom`):

- **Run all unit tests**:
  ```bash
  CI=true pnpm test
  ```
- **Run a single unit test file**:
  ```bash
  CI=true pnpm vitest run --config=vitest.config.ts --project=unit src/lib/<Component>/<Component>.test.tsx
  ```
- **Run Storybook story tests** (when stories, decorators, or interactive UI behavior changed):
  ```bash
  CI=true pnpm test:storybook
  ```

## 4. Production Bundle & Declaration Check

Verify ESM/CJS output, Rollup externalization, `'use client';` banners, PostCSS `@layer` wrapping, and rolled-up `.d.ts` generation:

```bash
CI=true pnpm build
```

> Note: `dist/` is gitignored, so running `pnpm build` will not dirty `git status`.

## 5. Final Read-Only Git Check

Confirm only intended files were modified or created:

```bash
git status -s
```
