# Koval UI Theme Token Reference (`src/lib/Theme/theme.ts`)

> **Reminder**: Never guess new tokens or modify existing values without explicit user direction. Use this table purely to look up existing `--kg-*` custom properties when styling components or discussing options with the user.

## 1. Typography & Base Sizing

| `theme.ts` Key | CSS Custom Property | In `PublicThemeType`? | Default (`Podil`) |
| :--- | :--- | :--- | :--- |
| `fontFamily` | `--kg-font-family` | Yes | `'Rubik Variable', sans-serif` |
| `fontFamilyMonospace` | `--kg-font-family-monospace` | Yes | `"SF Mono", "Courier New", ...` |
| `sizeUnit` | `--kg-size-unit` | No (internal) | `6px` |
| `inputWidth` | `--kg-input-width` | No (internal) | `240px` |
| `inputHeight` | `--kg-input-height` | No (internal) | `38px` |
| `fontSizeH1`..`fontSizeH6` | `--kg-font-size-h1`..`--kg-font-size-h6` | Yes | `36px`, `28px`, `24px`, `22px`, `18px`, `16px` |
| `fontSizeText` | `--kg-font-size-text` | Yes | `16px` |
| `fontSizeLarge` | `--kg-font-size-large` | Yes | `18px` |
| `fontSizeMedium` | `--kg-font-size-medium` | Yes | `16px` |
| `fontSizeSmall` | `--kg-font-size-small` | Yes | `14px` |
| `fontSizeExtraSmall` | `--kg-font-size-extra-small` | No (internal) | `12px` |
| `fontWeightLighter` | `--kg-font-weight-lighter` | No (internal) | `300` |
| `fontWeightNormal` | `--kg-font-weight-normal` | Yes | `400` |
| `fontWeightBolder` | `--kg-font-weight-bolder` | Yes | `500` |
| `fontWeightBold` | `--kg-font-weight-bold` | Yes | `600` |

## 2. Surfaces, Brand Palette & Semantic Info Colors

| `theme.ts` Key | CSS Custom Property | In `PublicThemeType`? | Semantic Role |
| :--- | :--- | :--- | :--- |
| `textColor` | `--kg-text-color` | Yes | Primary readable text color |
| `background000`..`background600` | `--kg-background-000`..`--kg-background-600` | Yes | Surface elevation scale (`000` paper -> `600` darkest contrast) |
| `colorDo` | `--kg-color-do` | Yes | Primary brand color (contrasts with `background000` & `background600`) |
| `colorRe` | `--kg-color-re` | Yes | Dark primary brand shade (contrasts with `background000` & `colorDo`) |
| `colorMi` | `--kg-color-mi` | Yes | Light primary brand tint (contrasts with `background600` & `colorDo`) |
| `colorFa` | `--kg-color-fa` | Yes | Secondary/accent brand color |
| `colorSol` | `--kg-color-sol` | Yes | Dark secondary brand shade |
| `colorLa` | `--kg-color-la` | Yes | Light secondary brand tint |
| `colorError` | `--kg-color-error` | Yes | Error / danger / invalid state |
| `colorWarning` | `--kg-color-warning` | Yes | Warning state |
| `colorSuccess` | `--kg-color-success` | Yes | Success / valid state |
| `colorAction` | `--kg-color-action` | Yes | Action / link highlight |

## 3. Shadows, Borders, Motion & Stacking (Internal Tokens)

| `theme.ts` Key | CSS Custom Property | Default |
| :--- | :--- | :--- |
| `shadowColor` | `--kg-shadow-color` | `color-mix(in srgb, var(--kg-background-600) 11%, transparent)` |
| `shadow050`, `shadow100`, `shadow200` | `--kg-shadow-050`, `--kg-shadow-100`, `--kg-shadow-200` | `3px` / `6px` / `9px` offset drop shadows |
| `textShadow` | `--kg-text-shadow` | `1px 1px 1px rgb(0 0 0 / 66%)` |
| `borderRadius100`..`borderRadius500` | `--kg-border-radius-100`..`--kg-border-radius-500` | `2px`, `3px`, `6px`, `9px`, `12px` |
| `borderWidth100`..`borderWidth300` | `--kg-border-width-100`..`--kg-border-width-300` | `1px`, `2px`, `3px` |
| `timeXS`, `timeSM`, `timeMD`, `timeLG`, `timeXL` | `--kg-time-xs`..`--kg-time-xl` | `111ms`, `333ms`, `666ms`, `999ms`, `1666ms` |
| `zIndex000`..`zIndex400`, `zIndexMax` | `--kg-z-index-000`..`--kg-z-index-400`, `--kg-z-index-max` | `0`, `1`, `33`, `666`, `9999`, `2147483647` |
