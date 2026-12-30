# Shared Story Controls, Mappings & Mocks Catalog

Always check these internal helpers before writing custom `argTypes` or mock data in `*.stories.tsx`:

## 1. Input Controls (`@/internal/inputs/storybook/*`)

- **`prefixControl`** (`@/internal/inputs/storybook/prefixControl.ts`):
  - Radio toggle between `'noPrefix'` (`undefined`) and `'withPrefix'` (`CloudUpload` icon).
- **`validationControl`** (`@/internal/inputs/storybook/validationControl.ts`):
  - Radio toggle across 7 textual validation modes: `noValidator`, `syncValidator` (`value.length < 4`), `asyncValidator` (1000ms async check), and external `ValidationState` values (`error`, `valid`, `inProgress`, `pristine`).
- **`validationControlBoolean`** (`@/internal/inputs/storybook/validationControl.ts`):
  - Same 7-mode radio control tailored for `InputCheckbox` / boolean interactive inputs (`value !== true`).
- **`validationControlNumber`** (`@/internal/inputs/storybook/validationControl.ts`):
  - Same 7-mode radio control tailored for `InputNumber` / `InputNumeric` / `InputRange` (`value > 3`).
- **`validationControlDate`** (`@/internal/inputs/storybook/validationControl.ts`):
  - Same 7-mode radio control tailored for `InputDate` / `InputDateTime` (`2018-07-23`).
- **`patternControl`** (`@/internal/inputs/storybook/patternControl.ts`):
  - Radio toggle for common HTML `pattern` regex presets on textual inputs.

## 2. Locale Controls (`@/internal/locale`)

- **`localeControl`** (`@/internal/locale` / `src/internal/locale/localeControl.ts`):
  - Radio selector testing `undefined` (browser default), `'en-US'`, `'de-DE'`, `'ga-IE'`, `'ka-GE'`, `'zgh-Tfng-MA'`, `'is-IS'`, and `'uk-UA'`. Use on any `Intl`-backed component (`DateTime`, `Number*`, `Name*`, `DataTable`).

## 3. Action Bar Mocks (`@/internal/Actions/mockActions.ts`)

- **`actionsMockMultiple`**: Mixed flat actions + nested 2-button `[danger, success]` tuple row with `fn()` `onClick` spies and `@/internal/Icons`.
- **`actionsMockMultipleFlat`**: Flat list of 6 actions (default, icon, link, long label, danger, success).
- **`actionsMockDouble`**: Single 2-button `[danger, success]` tuple row.

Use with a radio mapping on `actions` prop (`Card`, `Dialog`, `Drawer`, `Notification`, `Menu`):

```tsx
import {actionsMockDouble, actionsMockMultiple} from '@/internal/Actions/mockActions.ts';

actions: {
    options: ['noActions', 'with2Actions', 'withAllActions'],
    mapping: {
        noActions: undefined,
        with2Actions: actionsMockDouble,
        withAllActions: actionsMockMultiple,
    },
    control: {
        type: 'radio',
        labels: {
            noActions: 'No actions',
            with2Actions: '2 actions',
            withAllActions: 'With all actions',
        },
    },
},
```

## 4. Placeholder Images (`@/internal/image-placeholder`)

Never hardcode external image URLs (such as `picsum.photos`) in stories or story mocks—they break offline, slow down tests, and cause nondeterministic Chromatic diffs. Use `createImagePlaceholder(width, height, options?)` from `@/internal/image-placeholder` instead (*story/mock-only*: do not import it in public `src/lib/` runtime component code).

### Options (`ImagePlaceholderOptions`)

| Option | Default | Behavior |
| :--- | :--- | :--- |
| `bg?: string` | `theme.colorDo` (`#e3a075`) | Background fill color (any valid CSS color string). |
| `fg?: string` | Auto (`#ffffff` or `#000000`) | Foreground color for label text, corner brackets, and dot grid. When omitted, picks `#ffffff` on dark `bg` or `#000000` on light `bg` via WCAG 2.1 relative luminance. |
| `text?: string` | `` `${width}×${height}` `` | Centered label rendered in `'Rubik Variable', system-ui, sans-serif` at normal weight (`400`), clamped to `12px`–`56px`. |
| `frame?: boolean` | `true` | Draws `4px` L-shaped corner brackets (`minSide >= 48`) and a subtle `6px`-rhythm dot grid (`minSide >= 96`). Pass `false` for solid background + text only. |
| `mimeType?: 'image/png' \| 'image/webp' \| 'image/jpeg'` | `'image/webp'` | Output data URL MIME type. |

### Usage Patterns

- **Standard story image** (`Picture`, `Figure`, `Tabs`, `Card`):
  ```tsx
  import {createImagePlaceholder} from '@/internal/image-placeholder';

  const src = createImagePlaceholder(666, 333);
  ```
- **Multi-slide distinct colors & labels** (`Carousel`):
  ```tsx
  import {theme} from '@/lib/Theme';
  import {createImagePlaceholder} from '@/internal/image-placeholder';

  const SLIDE_COLORS = [
      theme.colorDo,
      theme.colorRe,
      theme.colorMi,
      theme.colorFa,
      theme.colorSol,
      theme.colorLa,
  ];

  const slides = SLIDE_COLORS.map((bg, index) => {
      const label = `Slide #${index + 1}`;
      return {alt: label, src: createImagePlaceholder(666, 333, {bg, text: label})};
  });
  ```
- **Tiny icons** (`Notification`):
  ```tsx
  const icon = createImagePlaceholder(33, 33, {text: 'K'});
  ```
- **High-volume / virtualized mocks** (`VirtualList`):
  Cache generated data URLs in a module-level `Map` keyed by `${height}-${bg}` (or `bg` for fixed sizes) so scrolling through thousands of rows reuses a small set of canvases instead of generating one per row.

## 5. Custom Non-Serializable Prop Mapping Pattern

Storybook URL args cannot serialize React components or JSX elements directly. Always map string keys to components/elements:

```tsx
import {CloudUpload, IconFile} from '@/internal/Icons';

prefix: {
    options: ['noPrefix', 'withPrefix'],
    mapping: {
        noPrefix: undefined,
        withPrefix: IconFile,
    },
    control: {
        type: 'radio',
        labels: {
            noPrefix: 'No prefix',
            withPrefix: 'With prefix',
        },
    },
},
```

## 6. Standard `argTypes` Table Cleanup Snippet

Keep the Storybook Controls panel focused on user-configurable props by hiding base `LibraryProps` and callbacks:

```tsx
argTypes: {
    className: {table: {disable: true}},
    id: {table: {disable: true}},
    role: {table: {disable: true}},
    onClick: {table: {disable: true}},
},
```
