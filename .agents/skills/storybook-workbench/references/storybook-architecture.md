# Koval UI Storybook Configuration & Custom Addon Architecture

## 1. `.storybook/` File Responsibilities

- **`.storybook/main.ts`**:
  - Matches `../src/**/*.mdx` and `../src/**/*.stories.@(js|jsx|mjs|ts|tsx)`.
  - Loads addons: `@storybook/addon-links`, `@storybook/addon-docs`, `@storybook/addon-mcp`, `@storybook/addon-vitest`.
  - Uses `reactDocgen: 'react-docgen-typescript'` to populate `<ArgTypes />` from TypeScript prop types and JSDoc comments.
  - `viteFinal` strips `vite:dts` (`withoutVitePlugins(config.plugins, ['vite:dts'])`) so Storybook inherits `vite.config.ts` (`alias-kitchen`, `vite-plugin-svgr`, `postcss-preset-env`, and `wrapInLayerPlugin`) without running declaration bundling during docs builds.
  - Serves `../public` via `staticDirs`.
- **`.storybook/preview.tsx`**:
  - Imports `@fontsource-variable/rubik/wght.css` and `@/lib/CSS/styles.css`.
  - Configures `storySort.order` (`Intro`, `Theme`, `Layout`, `Inputs`, `Typography`, `Embeds & IFrame`, `Components`, each with `['Description']` first).
  - Registers `customViewports` (`viewportXS`..`viewportXL`).
  - Wraps all stories globally via `decorators: [withThemeProvider(Provider)]` and populates `initialGlobals.themes` (`Podil`, `Dnipro`, `Dovzhenko`).
- **`.storybook/manager.ts` & `.storybook/kovalTheme.ts`**:
  - Applies custom Koval branding (`kovalTheme`) to Storybook's Manager shell.
  - Registers the internal Theme Playground addon (`TOOL_ID` toolbar theme selector + `PANEL_ID` interactive CSS token editor panel).

## 2. Custom Theme Playground Addon (`src/env/theme-playground/`)

- Located in `src/env/theme-playground/` (`ThemeSwitcherTool.tsx`, `PlaygroundPanel/`, `useGlobalThemes.ts`, `constants.ts`).
- **Strict Module Boundary**: `eslint.config.js` and `AGENTS.md` forbid importing anything from `src/env/` inside `src/lib/`. On the other hand, `src/env/**/*.{ts,tsx}` and `.storybook/*.{ts,tsx}` are allowed to import `devDependencies` (such as `storybook/manager-api` and `@storybook/icons`).
- **Theme Guideline Reminder**: Never guess or alter theme definitions/colors in `initialGlobals.themes` or `src/lib/Theme/*` without explicitly asking the user first (see `manage-themes`).

## 3. Top-Level Documentation Pages (`src/storybook-pages/`)

Standalone MDX pages that are not tied to a single component live in `src/storybook-pages/`:
- `Intro.mdx` (`title="Intro"`)
- `Theme.mdx` + `ThemePalette.tsx` (`title="Theme"`)
- `Layout_Description.mdx` (`title="Layout/Description"`)
- `Inputs_Description.mdx` (`title="Inputs/Description"`)
- `Typography_Description.mdx` (`title="Typography/Description"`)
- `Embeds_Description.mdx` (`title="Embeds & IFrame/Description"`)
- `Components_Description.mdx` (`title="Components/Description"`)
