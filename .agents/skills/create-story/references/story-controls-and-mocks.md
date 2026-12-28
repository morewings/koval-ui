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

## 4. Custom Non-Serializable Prop Mapping Pattern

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

## 5. Standard `argTypes` Table Cleanup Snippet

Keep the Storybook Controls panel focused on user-configurable props by hiding base `LibraryProps` and callbacks:

```tsx
argTypes: {
    className: {table: {disable: true}},
    id: {table: {disable: true}},
    role: {table: {disable: true}},
    onClick: {table: {disable: true}},
},
```
