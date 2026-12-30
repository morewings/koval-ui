---
name: create-story
description: >-
  Author or update Koval UI Storybook 10 CSF3 stories (*.stories.tsx),
  companion MDX documentation pages (*.mdx), and chapter pages
  (src/storybook-pages/*.mdx). Use when creating stories for new or existing
  components, configuring story controls/mappings, adding story play functions,
  or editing component MDX documentation.
---

# Create & Update Koval UI Stories and MDX Docs

Follow these conventions whenever creating or updating `*.stories.tsx` and companion `*.mdx` files.

> **Rule #1 (Git)**: Never stage or commit files (`git add`, `git commit`, etc. are forbidden).
>
> **Strict Browser Policy (Local Chrome via Chrome MCP ONLY)**: When previewing or visually verifying stories and MDX docs in a browser, **always use the local Google Chrome browser via Chrome MCP** (see the `storybook-workbench` skill). Never use Playwright scripts, Puppeteer, webview browsers, or any other browser alternatives.

## 1. Storybook 10.6 Package Imports

Always use Storybook 10 entry points (do **not** use legacy Storybook 7/8 packages):

- **In `<Component>.stories.tsx`**:
  ```tsx
  import type {Meta, StoryObj} from '@storybook/react-vite';
  import {fn} from 'storybook/test'; // plus expect, userEvent, within when writing play tests
  ```
- **In `<Component>.mdx`**:
  ```mdx
  import {Meta, Primary, ArgTypes, Canvas, Source, Markdown, Stories} from "@storybook/addon-docs/blocks";
  ```

## 2. Global `<Provider>` & Sidebar Taxonomy Rules

1. **Never wrap stories in `<Provider>`**: `.storybook/preview.tsx` already decorates every story with `withThemeProvider(Provider)`. Wrapping a story in `<Provider>` breaks the Storybook toolbar Theme Switcher (`Podil`, `Dnipro`, `Dovzhenko`) and Theme Playground panel.
   - *Theme note*: Never hardcode or invent theme overrides in stories; if a story touches theming decisions, ask the user (see `manage-themes`).
2. **Use valid top-level sidebar categories** (configured in `.storybook/preview.tsx` `storySort.order`):
   - `Layout/<Name>`
   - `Inputs/<Name>`
   - `Typography/<Name>` (or `Typography/Number/<Name>`, `Typography/Name/<Name>`)
   - `Embeds & IFrame/<Name>`
   - `Components/<Name>`
3. **Keep `.stories.tsx` and `.mdx` titles identical**:
   - `meta.title` in `<Component>.stories.tsx` and `<Meta title="..." of={ComponentStories} />` in `<Component>.mdx` **must match character-for-character** so Storybook binds the Docs tab to the stories without creating duplicate or orphaned sidebar entries.

## 3. Controls, Mocks & Story Patterns

Before defining custom `argTypes`, reuse Koval UI's shared controls and mocks in `src/internal/` (`prefixControl`, `validationControl*`, `patternControl`, `localeControl`, `actionsMock*`, `createImagePlaceholder`). Full catalog and mapping examples live in [story-controls-and-mocks.md](./references/story-controls-and-mocks.md).

- **Hide base/noise props from Controls table**: Disable `className`, `id`, `role`, and `on*` callbacks via `{table: {disable: true}}` in `argTypes`, while binding event spies (`onClick: fn()`, `onChange: fn()`) in `meta.args`.
- **Map non-serializable props via radio controls**: For icon components (`FC`), JSX slots, validator functions, or complex data presets, use `options: [...]`, `mapping: {...}`, and `control: {type: 'radio', labels: {...}}`.
- **Uncontrolled vs. Controlled stories**:
  - React hooks (`useState`, `useCallback`) inside `render: args => { ... }` are explicitly allowed in `*.stories.*` by `eslint-plugin-storybook` (`flat/recommended`) in `eslint.config.js`. Prefer arrow functions for story `render`, `play`, and helper functions.
  - On stateful stories, set `parameters: {docs: {source: {language: 'tsx', type: 'code'}}}` for clean Docs code snippets (see `src/lib/InputText/InputText.stories.tsx`).
- **Imperative overlay stories** (`Dialog`, `Drawer`, `Toast`, `Notification`): Use `parameters: {layout: 'fullscreen'}` and render a trigger `<Button>` calling `useDialogState('story-unique-id')` / `useToastState()` alongside the overlay component.
- **Multi-component directories** (`Text/`, `Number/`, `Name/`, `Layout/`, `Skeleton/`, `Navigation/`): Create one `<SubComponent>.stories.tsx` and one `<SubComponent>.mdx` per public component rather than combining unrelated components into one story file.
- **Chromatic determinism & CI performance**:
  - Always seed `@faker-js/faker` (`const SEED = 666;`) so visual regression snapshots in Chromatic are deterministic.
  - Never use external image URLs (such as `picsum.photos`) in stories or story mocks. Use `createImagePlaceholder(width, height, options?)` from `@/internal/image-placeholder` so stories work offline and keep Chromatic snapshots enabled (avoid `chromatic: {disableSnapshot: true}`). For virtualized/high-volume story mocks (e.g., `VirtualList`), cache generated data URLs in a module-level `Map`.
  - Add `tags: ['!test']` to heavy benchmark/stress stories (e.g., 50k rows in `DataTable.stories.tsx`) so `pnpm test:storybook` stays fast.

## 4. Companion `<Component>.mdx` Structure

Every story file should have a companion `<Component>.mdx` documenting public usage. When aligning descriptions, prop terminology, or usage notes with `koval.support`, load the **`koval-ui` MCP server's built-in `docs-research` skill** first (`docs_fetch("skill://docs-research/SKILL.md")` or `resources/read`), then use `docs_search` and `docs_fetch` to read full published pages rather than snippets:

```mdx
import {
    Meta,
    ArgTypes,
    Markdown,
    Primary,
} from "@storybook/addon-docs/blocks";
import { ComponentName } from "./ComponentName.tsx";
import * as ComponentNameStories from "./ComponentName.stories";

<Meta title="Components/ComponentName" component={ComponentName} of={ComponentNameStories} />

# ComponentName

Short description of the component and the native HTML element/API it wraps.

## Imports

<Markdown>{`
\`\`\`ts
import {ComponentName} from 'koval-ui';
\`\`\`
`}</Markdown>

<Primary />

<ArgTypes of={ComponentName} />
```

## 5. Format, Preview & Validate

1. Format code and MDX files:
   ```bash
   CI=true pnpm fix:code && CI=true pnpm fix:mdx && CI=true pnpm lint:types
   ```
2. Run Storybook smoke/interaction tests as a standalone command (no `CI=true` prefix):
   ```bash
   pnpm test:storybook
   ```
3. Run the static docs build (separate check, sandboxed):
   ```bash
   CI=true pnpm build:docs
   ```
4. For live visual verification across themes and viewports, inspect the story in the **local Chrome browser via Chrome MCP** following `storybook-workbench`.
