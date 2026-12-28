---
name: manage-themes
description: >-
  Manage and update Koval UI themes, --kg-* CSS custom property tokens
  (src/lib/Theme/theme.ts), PublicThemeType, built-in theme presets (Podil,
  Dnipro, Dovzhenko), theme-placeholder.css generation, and Storybook theme
  palettes/playground. Use whenever a task touches theme tokens, colors,
  typography scales, spacing/radii/shadows, theme presets, or theming CSS.
---

# Manage Koval UI Themes & Design Tokens

Use this skill whenever working on `src/lib/Theme/*`, `--kg-*` design tokens, `convertTheme.ts`, Storybook's `Theme.mdx` / `ThemePalette.tsx`, or `src/env/theme-playground/*`.

> **CRITICAL THEMING RULE — ALWAYS ASK THE USER, NEVER GUESS**:
> Theming in Koval UI is **active, ongoing design work**.
> - **NEVER guess, invent, or extrapolate** any theme decision—including color hex/RGB/`color-mix` values, musical-note brand color roles (`colorDo`..`colorLa`), background elevation steps (`background000`..`background600`), semantic info colors, contrast pairings, font stacks/sizes/weights, spacing/radius/shadow/duration/z-index values, token names, or whether a token belongs in `PublicThemeType` vs. internal `theme.ts`.
> - If a component seems to need a new `--kg-*` token, or if any detail of a requested theme change is unspecified or ambiguous, **STOP and ask the user for exact values and confirmation before editing files**.
>
> **Rule #1 (Git)**: Never execute git write commands (`git add`, `git commit`, etc.).
>
> **Strict Browser Policy (Local Chrome via Chrome MCP ONLY)**: When inspecting theme palettes, contrast, or live Theme Playground changes in a browser, **always use the local Google Chrome browser via Chrome MCP**. Never use Playwright scripts, Puppeteer, webview browsers, or any other browser alternative.

## 1. Clarify Before Editing (Mandatory Checklist)

Before making any theme or token modification, confirm all of the following with the user (ask directly for anything not explicitly provided):

1. **Exact token name & value(s)**: Exact camelCase key in `theme.ts` (which maps to `--kg-<kebab-case>`) and its exact CSS value.
2. **Public vs. internal visibility**: Should consumers be allowed to override this token on `<Provider theme={...}>` via `PublicThemeType.ts`, or should it stay internal to `theme.ts`?
3. **Preset behavior**: What exact values should each built-in preset (`themePodil`, `themeDnipro`, `themeDovzhenko`, or a new preset) use?
4. **Documentation & Playground exposure**: Should the token or preset be surfaced in `src/storybook-pages/Theme.mdx`, `ThemePalette.tsx`, `.storybook/preview.tsx`, or `src/env/theme-playground/`?

For the complete mapping of current `theme.ts` keys to `--kg-*` variables and `PublicThemeType` exposure, read [theme-tokens.md](./references/theme-tokens.md). You may also load the **`koval-ui` MCP server's built-in `docs-research` skill** (`docs_fetch("skill://docs-research/SKILL.md")` or `resources/read`) to search and fetch full `/docs/theme` pages from `koval.support` for background context—while still always asking the user before making any theme decisions.

## 2. Theme System Architecture & Update Procedure

Once the user has confirmed every value and design choice:

1. **Update base tokens (`src/lib/Theme/theme.ts`)**:
   - `convertThemeVarName` (`src/internal/utils/convertThemeVarName.ts`) converts each camelCase key to `--kg-<kebab-case>` at runtime inside `<Provider>` via `css-vars-hook` (`RootThemeProvider`).
2. **Update public TypeScript contract (`src/lib/Theme/PublicThemeType.ts`)** *(only if confirmed public)*:
   - Add the optional property referencing `ThemeType['<tokenName>']` with a JSDoc comment describing contrast/usage expectations (matching `react-docgen-typescript`).
3. **Update built-in theme presets**:
   - `src/lib/Theme/themePodil.ts` (default warm brand palette)
   - `src/lib/Theme/themeDnipro.ts` (swaps `Do`/`Re`/`Mi` with `Fa`/`Sol`/`La`)
   - `src/lib/Theme/themeDovzhenko.ts` (monochrome testing theme)
   - If adding a new preset, export it from `src/lib/Theme/index.ts` and `src/lib/index.ts`, register it in `.storybook/preview.tsx` (`initialGlobals.themes`), and add a section in `src/storybook-pages/Theme.mdx`.
4. **Regenerate static CSS placeholder (`src/lib/Theme/theme-placeholder.css`)**:
   ```bash
   CI=true pnpm convert:theme
   ```
   *(Required on every `theme.ts` change; PR CI runs `convert:theme`.)*
5. **Consume tokens in component CSS (`*.module.css`)**:
   - Reference `var(--kg-<kebab-case>)` inside `.module.css` files.
   - Do **not** manually add `@layer`; `wrapInLayerPlugin.ts` wraps every `.module.css` file in `@layer koval-components` after `@layer koval-reset, koval-components` (reset lives in `src/lib/CSS/styles.css` scoped to `:where(.koval-provider)`).

## 3. Visual & Automated Verification

1. Run static checks, theme sync, and docs build:
   ```bash
   CI=true pnpm convert:theme && CI=true pnpm fix:code && CI=true pnpm fix:style && CI=true pnpm fix:mdx
   CI=true pnpm lint:types && CI=true pnpm build && CI=true pnpm build:docs
   ```
2. Visually inspect the changes in **local Chrome via Chrome MCP** (with `pnpm start:docs` running):
   - Check `http://localhost:6006/?path=/docs/theme--docs` (`ThemePalette` swatches).
   - Preview affected components via `/iframe.html?id=<story-id>&viewMode=story&globals=selectedTheme:<Podil|Dnipro|Dovzhenko>` and the Storybook **Theme playground** panel.
