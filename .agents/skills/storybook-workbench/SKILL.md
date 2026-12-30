---
name: storybook-workbench
description: >-
  Run, inspect, configure, and debug Koval UI's Storybook 10 workbench,
  @storybook/addon-mcp endpoint, live UI previews in local Google Chrome via
  Chrome MCP, custom Theme Playground addon, @storybook/addon-vitest, and
  static docs/Chromatic builds. Use when starting Storybook, visually inspecting
  stories across themes/viewports, using Storybook MCP, or editing .storybook/*.
---

# Work with Koval UI Storybook Workbench

Use this workflow to operate Storybook 10 (`@storybook/react-vite`), inspect live stories, query Storybook's MCP endpoint, and maintain `.storybook/*` configuration.

> **Rule #1 (Git)**: Never execute write git commands (`git add`, `git commit`, etc.).
>
> **CRITICAL BROWSER REQUIREMENT — Local Chrome via Chrome MCP ONLY**:
> All live Storybook browsing, visual verification, DOM/computed-CSS inspection, console/network checking, theme switching, and responsive viewport testing **MUST be performed in the local Google Chrome browser using the Chrome MCP tools**.
> - **NEVER** use Playwright scripts/CLIs, Puppeteer, built-in webview browsers, `curl` HTML scraping, or any other browser alternative to inspect Storybook or local UI.
> - If Chrome MCP is disconnected or unavailable, stop and ask the user to enable/connect Chrome MCP rather than falling back to Playwright or another browser.

## 1. Starting & Building Storybook

- **Start local Storybook dev server** (port `6006`, configured with `--no-open`):
  ```bash
  pnpm start:docs
  ```
  Run this as a background daemon process when you need an active server for Chrome MCP inspection or `@storybook/addon-mcp`.
- **Build static Storybook docs** (`storybook-static/`):
  ```bash
  CI=true pnpm build:docs
  ```
  Run `build:docs` whenever `.storybook/*`, `src/storybook-pages/*`, `*.mdx`, or `react-docgen-typescript` prop types change—neither `tsc` nor `vite build` compiles MDX pages.

## 2. Inspecting Live Stories in Local Chrome (Chrome MCP)

Once `http://localhost:6006` is running, use **Chrome MCP** in the local Chrome browser:

1. **Direct Story Iframe URLs (Fastest for Component & CSS Inspection)**:
   Open the isolated preview iframe without Manager chrome overhead:
   - Default theme (`Podil`):
     `http://localhost:6006/iframe.html?id=<category-component>--<story-slug>&viewMode=story`
     *(Example: `http://localhost:6006/iframe.html?id=components-button--primary&viewMode=story`)*
   - Switch built-in themes via URL globals:
     - `&globals=selectedTheme:Podil`
     - `&globals=selectedTheme:Dnipro`
     - `&globals=selectedTheme:Dovzhenko`
   - Docs page view:
     `http://localhost:6006/?path=/docs/<category-component>--docs`
2. **Responsive Viewport Verification via Chrome MCP**:
   Resize or emulate Koval UI's 5 canonical viewports (defined in `.storybook/preview.tsx`) in local Chrome:
   - `viewportXS`: `320×568`
   - `viewportSM`: `768×1024`
   - `viewportMD`: `1024×768`
   - `viewportLG`: `1440×900`
   - `viewportXL`: `1920×1080`
3. **Inspecting Cascade Layers & `--kg-*` Variables**:
   Use Chrome MCP DevTools inspection (DOM snapshot, computed styles, console logs) to verify `@layer koval-reset, koval-components` specificity and `--kg-*` custom properties applied by `.koval-provider`.

## 3. MCP Servers (`@storybook/addon-mcp` & `koval-ui` Docs MCP)

Two distinct MCP servers are available when working on Koval UI docs and stories:

1. **Local Storybook MCP (`@storybook/addon-mcp`)**:
   - `.storybook/main.ts` registers `@storybook/addon-mcp`, serving `http://localhost:6006/mcp` while `pnpm start:docs` is running.
   - Provides live local story index lookup, `preview-stories`, and `get-storybook-story-instructions`.
2. **Published Koval UI Docs MCP (`koval-ui`)**:
   - Configured in `.agents/plugins/koval-docs/mcp_config.json` (and `.mcp.json`) at `https://koval.support/mcp`.
   - Exposes `docs_search`, `docs_fetch`, and the built-in **`docs-research` MCP skill** (`skill://docs-research/SKILL.md`), which can be read via `docs_fetch("skill://docs-research/SKILL.md")` or `resources/read`.
   - Load `skill://docs-research/SKILL.md` before researching published `koval.support` docs so you follow its search → fetch full page (`#heading-id` optional) → cite URLs workflow rather than relying on search snippets.

## 4. Storybook Test Runner & Chromatic Pipeline

- **Automated story tests (`@storybook/addon-vitest`)**:
  ```bash
  pnpm test:storybook
  ```
  Executes all stories in `vitest.config.ts` (`project: 'storybook'`), except stories opted out with `tags: ['!test']`.
- **Visual regression (`chromatic`)**:
  `.github/workflows/visual-testing.yml` builds `build:docs` and uploads changed stories to Chromatic (`--only-changed`). Keep all story dates, numbers, and Faker datasets deterministic (seeded), and use `createImagePlaceholder` from `@/internal/image-placeholder` instead of external image URLs (such as `picsum.photos`) so Chromatic snapshots stay enabled and deterministic.

For details on `.storybook/main.ts`, `.storybook/preview.tsx`, `.storybook/manager.ts`, and the custom Theme Playground addon in `src/env/theme-playground/`, read [storybook-architecture.md](./references/storybook-architecture.md).
