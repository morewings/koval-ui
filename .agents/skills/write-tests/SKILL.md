---
name: write-tests
description: >-
  Write, run, and debug Koval UI unit, component, hook, and Storybook
  interaction tests using Vitest 4 browser mode (vitest-browser-react,
  vitest/browser) and storybook/test. Use when creating *.test.ts(x) files,
  adding story play functions, backfilling test coverage, or diagnosing test
  failures.
---

# Write & Run Koval UI Tests

Follow this workflow when authoring or debugging unit/component tests (`*.test.ts`, `*.test.tsx`) or Storybook interaction tests (`play` functions in `*.stories.tsx`).

> **Rule #1 (Git)**: Never stage or commit test files (`git add`, `git commit`, etc. are forbidden).
>
> **Strict Browser Policy (Local Chrome via Chrome MCP ONLY)**: Whenever you need to visually inspect a component, reproduce a UI/DOM/CSS bug interactively, or debug rendered output in a live browser, **you MUST use the local Google Chrome browser via Chrome MCP**. Never spin up standalone Playwright scripts/CLIs, Puppeteer, webview browsers, or any other browser alternative.

## 1. Choose the Right Test Layer (`unit` vs. `storybook`)

`vitest.config.ts` defines two Vitest browser-mode projects:

1. **Unit & Component Tests (`--project=unit`, `<Component>.test.tsx`)**:
   - Standard Library API contract (`libraryAPITestCase`), `forwardRef`, prop combinations, controlled vs. uncontrolled state, custom/async input validation, `<Form>` serialization, global store hooks, and internal hooks (`src/internal/hooks/*`).
   - Exemplars in repo:
     - Presentational + icons + disabled states: `src/lib/Button/Button.test.tsx`
     - Form control + sync/async/external validation: `src/lib/InputText/InputText.test.tsx`
     - `<Provider>` store overlay + `<dialog>`: `src/lib/Dialog/Dialog.test.tsx`
2. **Storybook Story & `play` Tests (`--project=storybook`, `<Component>.stories.tsx`)**:
   - Smoke-renders every story (unless tagged `tags: ['!test']`) and executes `play` functions for documented multi-step user flows that also appear in Storybook's Interactions panel.

## 2. Core Vitest 4 Browser-Mode Rules

Koval UI tests run in a real browser DOM (not `jsdom`):

- **Async rendering with automatic `<Provider>`**: `vitest.config.ts` loads `src/internal/testUtils/setupVitest.tsx`, which imports `@/lib/CSS/styles.css` and extends `page.render(...)` and `page.renderHook(...)` from `vitest/browser` to wrap every rendered tree in `<Provider>` automatically. **Do not import or wrap `<Provider>` manually in individual test files.**
- **Custom theme or opt-out**: When a test explicitly needs a specific theme (`{theme: themeDnipro}`) or no provider (`{withoutProvider: true}`), import `render` / `renderHook` from `@/internal/testUtils`.
- **Real user events & locators**: Import `page` and `userEvent` from `vitest/browser`. Use `await page.render(...)`, `await page.renderHook(...)`, `await userEvent.click(...)`, `await userEvent.type(...)`, `await userEvent.clear(...)`, `await userEvent.keyboard(...)`, and `await page.viewport(width, height)`.
- **Auto-retrying assertions**: Use `await expect.element(locator).toBeVisible()`, `.toHaveAttribute(...)`, `.toHaveValue(...)`, `.toBeDisabled()`.
- **Include the Library API contract suite**: Call `libraryAPITestCase(Component, 'ComponentName', options)` from `@/internal/LibraryAPI/libraryAPITestCase.tsx` in every public DOM component's `describe` block.
- **Respect ESLint rules inside test files**:
  - Separate `import type` from value imports, keep 4-group import ordering (`builtin`, `external`, `@/**`, `./`), use `type` (never `interface`), prefer arrow functions over `function` declarations, and format with `{noBracketSpacing}`.
  - Helper React components inside `*.test.tsx` are still checked by `eslint-plugin-ssr-friendly`—keep direct `window`/`document` access inside `useEffect`, event handlers, or `test(...)` bodies.
  - Never import `@testing-library/react` or `@testing-library/jest-dom`.

For detailed patterns (store hooks under `<Provider>`, `AsyncFunction` validation & 1000ms debounce, portals/native `<dialog>`, and story `play` functions), read [browser-test-recipes.md](./references/browser-test-recipes.md).

## 3. Running & Verifying Tests

> **Sandbox & Prefix Note**: Vitest browser mode binds a localhost HTTP port, which fails with `ERR_ACCESS_DENIED` inside a network-isolated sandbox. Run static checks (`lint:types`, `lint:code`, `fix:code`) sandboxed with `--config.verify-deps-before-run=false`. Prefer `package.json` scripts (`pnpm test`, `pnpm test:storybook`, `pnpm test:coverage`) for full suites and `pnpm vitest run --config=vitest.config.ts ...` for targeted file runs or custom flags—always without `CI=true`, without `--config.verify-deps-before-run=false`, and without `&&` chaining so global command-prefix auto-approval matches cleanly when running outside the sandbox.

- **Run a single unit test file**:
  ```bash
  pnpm vitest run --config=vitest.config.ts --project=unit src/lib/<Name>/<Name>.test.tsx
  ```
- **Run all unit tests**:
  ```bash
  pnpm test
  ```
- **Run Storybook tests (single story file or full suite)**:
  ```bash
  pnpm vitest run --config=vitest.config.ts --project=storybook src/lib/<Name>/<Name>.stories.tsx
  pnpm test:storybook
  ```
- **Run combined `unit` + `storybook` tests with merged V8 coverage** (scoped to `src/lib/` and `src/internal/`, outputs reports to `coverage/`):
  ```bash
  pnpm test:coverage
  ```
- **Lint & typecheck test files**:
  ```bash
  CI=true pnpm fix:code && CI=true pnpm lint:types
  ```
