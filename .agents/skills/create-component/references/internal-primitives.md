# Koval UI Internal Primitives Catalog (`src/internal/`)

Always check and reuse these private modules before introducing new utilities, hooks, or icons. Remember: nothing in `src/internal/` may import from `devDependencies` or `src/env/`.

## 1. Base Component API (`@/internal/LibraryAPI`)

- **`LibraryProps`**: `AriaAttributes & {id?: string; role?: HTMLAttributes<HTMLDivElement>['role']; className?: string}`.
- **`DataAttributes`**: `Record<`data-${string}`, string>` allowing arbitrary `data-*` attributes.
- **`libraryAPITestCase`** (`@/internal/LibraryAPI/libraryAPITestCase.tsx`): *Test-only* helper (import only inside `*.test.tsx`, never in runtime component files!).

## 2. SSR-Safe Hooks (`@/internal/hooks/*`)

| Hook | Purpose |
| :--- | :--- |
| `useInternalId(id?)` | Uses React `useId()` fallback when consumer omits `id` |
| `useInternalRef(forwardedRef)` | Merges forwarded `ref` (callback or object) into an internal `RefObject` |
| `useLinkRefs(...refs)` | Synchronizes multiple React refs onto a single DOM element |
| `useSafeLayoutEffect` | `useLayoutEffect` in browser, `useEffect` on server (SSR-safe) |
| `useControllableState` | Manages controlled + uncontrolled value/defaultValue state pairs |
| `useSyncedState(value, transform?)` | Keeps mutable local state synced with an external prop via render-time `Object.is` comparison (avoids `setState` in `useEffect`) |
| `useCallbackRef` | Stable callback reference avoiding effect re-subscriptions |
| `useFocusTrap(el, active, enabled)` | Keyboard `Tab` / `Shift+Tab` focus containment inside overlays |
| `useDismiss` / `useOutsideClick` | Escape key and outside pointer click dismissal for popovers/menus |
| `useKeyPress` / `useEventListener` | Declarative DOM/keyboard event listeners |
| `useResizeObserver` / `useResizeObserverNew` | Element box resize tracking |
| `useMatchMedia` / `useBreakpoint` / `useViewportDimensions` | Responsive media query and viewport state |
| `useIsInViewport` / `useIsOverflow` | IntersectionObserver visibility & scroll overflow detection |
| `useInterval` / `useIsFirstRender` / `useSelfRerender` | Lifecycle & timer helpers |
| `useSupports` / `useDetectBrowser` / `useDocumentVisible` | CSS feature detection (`CSS.supports`), browser & visibility checks |

## 3. Form Input Primitives (`@/internal/inputs`)

- **Prop Types**: `NativePropsTextual`, `NativePropsInteractive`, `NativePropsNumeric`, `CallbackPropsTextual`, `CallbackPropsInteractive`, `ValidationProps`, `ValidationState` (`error`, `valid`, `inProgress`, `pristine`).
- **Validation Hooks**:
  - `useValidation({validation, hasValidators})` — returns `{validateTextual, validateInteractive, validity, setValidity}` wrapping native Constraint Validation API + 1000ms debounced async validation.
  - `useExternalValidation({errorMessage, inputRef, setValidity, validation})` — syncs server/external `ValidationState` onto `inputRef.current.setCustomValidity(...)`.
  - `useRevalidateOnFormChange(inputRef, validateFn, enabled)` — re-runs validation when sibling `<Form>` fields change.
  - `useHandleFormReset(setValidity)` — resets validation state on `<form>` reset.
  - `useValidationIcon(validity)` — resolves validation status icon component.
- **Shared CSS Selectors**: `src/internal/inputs/stateSelectorsTextual.css` and `stateSelectorsInteractive.css`.

## 4. Icons (`@/internal/Icons`)

- 53 ready-to-use React SVG icon components exported from `@/internal/Icons` (e.g., `IconClose`, `IconErrorOutline`, `IconValid`, `IconLoader`, `IconSearch` / `IconFilter`, `IconCalendar`, `IconClock`, `IconArrowUp`/`Down`/`Left`/`Right`, `CloudUpload`, `IconFile`, `IconPlay`, `IconPause`, `IconVolume`, etc.) built around `<Icon>` (`src/internal/Icons/Icon.tsx`) and `@material-symbols/svg-700` / `@phosphor-icons/core` (`*.svg?react` via `vite-plugin-svgr`).
- Note: `vite.config.ts` whitelists `/^@material-symbols/` and `/^@phosphor-icons/` in `rollupOptions.external` so imported SVGs are bundled cleanly into `dist/`.

## 5. UI Composition & State (`Actions`, `Portal`, `Transitions`, `store`, `locale`, `MediaEmbeds`, `utils`)

- **`@/internal/Actions`**: `ActionButton`, `Actions`, `ActionsTree`, `Variants` — standardized footer/toolbar action button rows used by `Card`, `Dialog`, `Drawer`, `Notification`, and `Menu`.
- **`@/internal/image-placeholder`**: `createImagePlaceholder` — *Story/mock-only* canvas placeholder generator (import only in `*.stories.tsx` and story mocks, never in runtime library component code).
- **`@/internal/Portal`**: SSR-safe React portal container for floating overlays.
- **`@/internal/Transitions`**: `Transition`, `SlideBottom`, `SlideLeft`, `SlideRight`, and `Transitions.module.css` keyframe classes.
- **`@/internal/store/createStoreProvider.tsx`**: Lightweight `useReducer` + React Context provider factory for imperative overlays (`Dialog`, `Drawer`, `Toast`, `Notification`).
- **`@/internal/locale`**: `useBrowserLocale`, `useLocalizedUnitName`, `countryCodes`, `currencyCodes`, `languageCodes`, `units`, and `localeControl`.
- **`@/internal/MediaEmbeds`**: `usePlay`, `useSound`, `useTime`, `useLoadingState`, `getFormattedTime`, `getFileName` for `Audio` and `Video`.
- **`@/internal/utils`**: `isBrowser`, `convertThemeVarName`, `get`, `set`, `last`, `without`, `createArray`, `rangeType`.
