# Koval UI — Native Modern Browser APIs Review & Migration Plan

> **Related Plan**: All `DataTable`-specific tasks (`src/lib/DataTable/*`) have been extracted into a dedicated document: [DATATABLE_NATIVE_APIS_PLAN.md](./DATATABLE_NATIVE_APIS_PLAN.md).
>
> **Architectural Decisions Locked In**
> 1. **Browser Target**: **Evergreen Latest** (latest Chromium, Safari, and Firefox — full adoption of modern Baseline features without legacy fallbacks; feature-detect only single-engine specs such as `EyeDropper`, `appearance: base-select`, `credentialless`, and `pictureInPictureEnabled`).
> 2. **Theming & CSS Variables**: **`css-vars-hook` stays** as Koval UI's core CSS custom-property engine (`RootThemeProvider` + `useLocalTheme`). Native Top Layer and CSS improvements are designed to *complement* `css-vars-hook` (eliminating `<Portal>` `useRootTheme()` workarounds and hoisting dynamic variables to container wrappers).
> 3. **DOM & API Evolution**: **Breaking DOM, ref-type, and prop-contract improvements are accepted** where native HTML/CSS/Web APIs produce cleaner semantics, smaller bundles, and better accessibility.

---

## 1. Executive Summary

### What Koval UI Already Gets Right
- **Cascade Layers & Scoped Reset**: `@layer koval-reset, koval-components` in [src/lib/CSS/styles.css](./src/lib/CSS/styles.css#L2-L105) + [wrapInLayerPlugin.ts](./wrapInLayerPlugin.ts#L3-L36) with zero-specificity `:where(.koval-provider)`.
- **Scoped Dynamic Variables via `css-vars-hook`**: `RootThemeProvider` in [src/lib/Provider/Provider.tsx](./src/lib/Provider/Provider.tsx#L35-L45) and declarative `useLocalTheme` bindings across components.
- **CSS Math & Container Units**: Pure CSS 3D polygon trigonometry (`tan(pi / var(--cells-amount))`) in [src/lib/Carousel/Carousel.module.css](./src/lib/Carousel/Carousel.module.css#L37-L44) and `100cqb` glyph scaling in [src/lib/Flag/Flag.module.css](./src/lib/Flag/Flag.module.css#L5-L18).
- **Native Elements & Selectors**: `<dialog>` (`showModal()`), `<picture>`, `<meter>`, `<progress>` (`:indeterminate`), `<datalist>`, Constraint Validation (`ValidityState`, `setCustomValidity`), `:user-invalid`, `:focus-visible`, and `:has()` prefix selectors.
- **Zero-Dependency Localization & Speech**: Direct use of `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.DisplayNames`, `SpeechSynthesis`, and the Web `Notification` API.

### Dependencies & Internal Plumbing Eliminated

Targeting **Evergreen Latest** while keeping `css-vars-hook` allows removing **3 external runtime dependencies** and **6 internal workaround modules**, plus **~870 lines of static lookup tables**:

| Target to Remove | Current Usage | Native Evergreen Replacement |
| :--- | :--- | :--- |
| `@floating-ui/react-dom` (`^2.1.9`) | `Tooltip`, `Menu` | **Popover API** (`popover="auto" \| "hint"`) + **CSS Anchor Positioning** (`anchor-name`, `position-area`, `position-try-fallbacks`, `anchor-size()`) |
| `awesome-debounce-promise` (`^2.1.0`) | `src/internal/inputs/useValidation.ts` | **`AbortController` / `AbortSignal`** + `setTimeout` (cancels in-flight async `fetch()` validators) |
| `use-debounce` (`^10.1.1`) | `src/internal/hooks/useIsOverflow.ts` | **CSS Scroll-Driven Animations** (`animation-timeline: scroll()`) and **`ResizeObserver`** |
| `src/internal/Portal` | `Drawer`, `Menu`, `Tooltip`, `Toast` | **Browser Top Layer** (`<dialog>` and `[popover]`) rendered in-place inside `<Provider>` |
| `src/internal/Transitions` | `Dialog`, `Drawer`, `Toast` | **CSS `@starting-style` + `transition-behavior: allow-discrete` + `overlay`** (and WAAPI `element.getAnimations()` where JS completion hooks are needed) |
| `useFocusTrap.ts` & `useDismiss.ts` | `Dialog`, `Drawer`, `Menu`, `Tooltip` | Native `<dialog>.showModal()`, `<dialog closedby="...">`, `popover="auto"`, `CloseWatcher`, and HTML `inert` |
| `useIsOverflow.ts` & `useDetectBrowser.ts` | `Tabs`, `NavPanel`, internal hooks | `@container` queries, `animation-timeline: scroll()`, `ResizeObserver`, and capability-specific `@supports` |
| `flagsDictionary.ts` & runtime locale `enum`s | `Flag`, `src/internal/locale/*` | Unicode Regional Indicator `String.fromCodePoint()` math + **`Intl.supportedValuesOf()`** + zero-cost TS `type` unions |

---

## 2. Approved Breaking DOM & Prop Contract Upgrades

Because breaking DOM improvements are accepted, the following structural cleanups are planned directly instead of maintaining legacy wrapper layers:

| Component | Current DOM / Contract | New Native DOM / Contract |
| :--- | :--- | :--- |
| **`Drawer`** | Portaled `<div>` + custom `.backdrop` `<div>` (`HTMLDivElement` ref) | In-place `<dialog>` (`showModal()` + native `::backdrop`, `HTMLDialogElement` ref) |
| **`Menu`** | Wrapper `<div class="reference">` + portaled `<div>` | Trigger with anchor/popover attributes + in-place `<menu popover="auto">` (`HTMLMenuElement` ref) |
| **`Tooltip`** | Wrapper `<div class="reference">` + portaled `<div>` with `interactive = true` focus trap | Anchor-linked trigger + in-place `<div role="tooltip" popover="hint">` (no focus trap) |
| **`Toast`** | Portaled `<div>` (no live region) | In-place `<output popover="manual">` (`HTMLOutputElement` ref; `role="alert"` for error/warning) |
| **`InputDateTime`** | Hidden `<input type="text">` marionette + `<InputDate>` + `<InputTime>` (`defaultValue` disabled) | Single native `<input type="datetime-local">` supporting `defaultValue`, `min`, `max`, `step`, `required`, `disabled` |
| **`InputDate`** | `32×32` `opacity: 0` `<input type="date">` + two `<label>`s mutated via `innerText` | Directly styled visible `<input type="date">` (preserving keyboard `YYYY/MM/DD` spinbuttons; `showPicker()` on click) |
| **`InputFile`** | `32×32` `<input type="file">` over icon + `<label>` | Full-box `<input type="file">` styled via `::file-selector-button` (enabling full-control OS file drag-and-drop) |
| **`Select`** | `size = 16` hijacked into `--select-width: 16ch` | `size` restored to native HTML `<select size>` (visible rows); intrinsic width / `field-sizing: content` |
| **`Layout` (`Grid`, `Row`, `Col`)** | Flexbox `display: flex` + 5-variable percentage `calc()` gap math | Native **CSS Grid** (`display: grid`, `subgrid` opt-in) + **`@container`** queries on `.grid` |
| **`Layout/Footer`** | `<div>` (missing `as="footer"`) | Semantic `<footer>` |
| **`DateTime`** | `<span>` (`HTMLSpanElement` ref; only `value?: string`) | Semantic `<time dateTime={iso}>` (`HTMLTimeElement` ref; accepts `string \| number \| Date`) |
| **`Number*`** (all 4) | `<span title={formattedValue}>` (`HTMLSpanElement` ref) | Semantic `<data value={String(value)}>` (`HTMLDataElement` ref; no redundant `title`; `value={0}` fixed) |
| **`Breadcrumbs` & `Pagination`** | Flat `<div>` containers + `.current { pointer-events: none }` | `<nav aria-label="..."><ol><li>` + `aria-current="page"` (`HTMLElement` ref) |
| **`Card`** | `<div>` with unconditional empty `<footer>` | `<article>` (or polymorphic `as`) with conditional `{actions.length > 0 && <footer>}` |
| **`Button`** | `<button><div class="content">{children}</div></button>` (invalid HTML) | `<button>` with `<span>` (omitted when `children` is empty so icon-only buttons center) + native form/popover/command props |
| **`Figure` & `Iframe`** | Extra alignment / `.ratio-container` wrapper `<div>`s | Single `<figure>` (`HTMLElement` ref) with logical `margin-inline`; single `Iframe` `LocalRoot` using CSS `aspect-ratio` |

---

## 3. Detailed Technical Findings & Upgrades by Pillar

### Pillar 1: Top Layer, Anchor Positioning, Declarative Invokers & Discrete CSS Transitions

#### 1.1 Unify All Overlays in the Browser Top Layer (Synergy with `css-vars-hook`)
- **Current Issue**:
  - [src/lib/Dialog/Dialog.tsx](./src/lib/Dialog/Dialog.tsx#L77-L126) renders in the Top Layer via `<dialog>.showModal()`, whereas [Drawer.tsx](./src/lib/Drawer/Drawer.tsx#L56-L77), [Menu.tsx](./src/lib/Menu/Menu.tsx#L125-L148), [Tooltip.tsx](./src/lib/Tooltip/Tooltip.tsx#L100-L122), and [Toast.tsx](./src/lib/Toast/Toast.tsx#L98-L139) portal to `document.body` via [Portal.tsx](./src/internal/Portal/Portal.tsx#L11-L27).
  - Portaling escapes `.koval-provider`, breaking `@layer koval-reset` and losing `--kg-*` inheritance (noted in [Menu.module.css](./src/lib/Menu/Menu.module.css#L8-L9): `/* Impossible to set via variable because it's outside of Provider */`), which forced every overlay to call `useRootTheme()` + `<LocalRoot theme={getTheme()}>` just to copy root variables onto `document.body`. Worse, **any `Menu`, `Tooltip`, or `Toast` opened inside a modal `Dialog` renders invisibly behind `<dialog>::backdrop`**.
- **Evergreen Native Solution**:
  - Render `Drawer` (`<dialog>`), `Menu` (`<menu popover="auto">`), `Tooltip` (`<div role="tooltip" popover="hint">`), and `Toast` (`<output popover="manual">`) **in-place** inside `<Provider>`.
  - Because Top Layer promotion is purely visual/composited, overlays remain DOM descendants of `<RootThemeProvider className="koval-provider">`—inheriting all `--kg-*` variables from `css-vars-hook` and `@layer koval-reset` automatically without `<Portal>` or `useRootTheme()` re-injection, and stacking above open `<Dialog>` modals in proper LIFO order.

#### 1.2 Replace `@floating-ui/react-dom` with CSS Anchor Positioning
- **Current Issue**: [Menu.tsx](./src/lib/Menu/Menu.tsx#L91-L106) and [Tooltip.tsx](./src/lib/Tooltip/Tooltip.tsx#L71-L82) run Floating UI's JS `autoUpdate` scroll/resize observers, bounding-rect math, JS `size()` width-copying middleware, and `<Arrow>` JS coordinate plumbing ([Arrow.tsx](./src/lib/Tooltip/Arrow.tsx#L21-L26) also drops `0px` coordinates due to truthy `if (top)` / `if (left)` checks).
- **Evergreen Native Solution**:
  - Link trigger and popover via `anchor-name` + `position-anchor` (or implicit `popovertarget` anchor association; scope dynamic anchor names cleanly via `useLocalTheme()`!).
  - Replace `offset()`, `flip()`, and `autoPlacement()` with `position-area` + `position-try-fallbacks: flip-block, flip-inline` (or custom `@position-try` rules).
  - Replace `Menu`'s `alignWidth` JS `size()` middleware with 1 CSS declaration: `inline-size: anchor-size(inline-size);`.
  - Position `Tooltip`'s arrow relative to `anchor()` edges purely on the compositor thread, and remove `@floating-ui/react-dom` from `package.json`.

#### 1.3 Fix `<dialog>` Lifecycle, `closedby`, Scroll Locking, `inert` & Invoker Commands
- **Current Issues**:
  - [Dialog.tsx](./src/lib/Dialog/Dialog.tsx#L73) calls [useFocusTrap.ts](./src/internal/hooks/useFocusTrap.ts#L9-L47) on top of `showModal()`, breaking `Tab` wrapping when first/last actions are `:disabled` and overriding `autofocus`.
  - [Dialog.tsx](./src/lib/Dialog/Dialog.tsx#L101-L111) listens to `onKeyDown` (`Escape`) instead of native `onCancel`/`onClose`; pressing `Escape` closes `<dialog>` immediately, skipping `onExit` and **permanently leaking `document.body.classList.add(classes.noScroll)`**.
  - Backdrop click detection (`event.target.nodeName === 'DIALOG'` at [Dialog.tsx](./src/lib/Dialog/Dialog.tsx#L90-L98)) misfires when dragging text selections from inside `.body` onto the backdrop.
  - `<H3>{dialogTitle}</H3>` ([Dialog.tsx](./src/lib/Dialog/Dialog.tsx#L129)) is not linked to `<dialog>` via `aria-labelledby`.
  - [ActionButton.tsx](./src/internal/Actions/ActionButton.tsx#L47) omits `type="button"` (submitting ancestor `<form>`s!) and renders `<button>` even for `ActionTypes.link`.
- **Evergreen Native Solution**:
  - Delete `useFocusTrap.ts` and `useDismiss.ts`.
  - Set native `<dialog closedby={closeOnClickOutside ? 'any' : 'closerequest'} aria-labelledby={titleId}>` on both `Dialog` and `Drawer`, synchronizing state from the native `onClose` event (which unifies backdrop light-dismiss, `Escape`, `<form method="dialog">`, and mobile `CloseWatcher` back-gestures).
  - Replace imperative `document.body.classList` scroll-locking with leak-proof CSS in `styles.css` / `Dialog.module.css`:
    ```css
    :root:has(dialog:modal) {
        overflow: hidden;
        scrollbar-gutter: stable;
    }
    ```
    plus `overscroll-behavior: contain` and `100dvh`.
  - Set `inert={index !== visibleCellIndex}` on off-axis 3D slides in [Carousel.tsx](./src/lib/Carousel/Carousel.tsx#L98-L102).
  - Expose declarative HTML attributes (`popoverTarget`, `popoverTargetAction`, `command`, `commandFor`, `formMethod`, `formNoValidate`, `name`, `value`) on [Button.tsx](./src/lib/Button/Button.tsx#L17-L51) and [ActionButton.tsx](./src/internal/Actions/ActionButton.tsx#L20-L65).

#### 1.4 Replace `<Transition>` JS `animationend` State Machine with `@starting-style` + `allow-discrete`
- **Current Issues**:
  - [Transition.tsx](./src/internal/Transitions/Transition.tsx#L78-L96) listens to `animationend` without checking `event.target === nodeRef.current`, so **any animated child element inside `Dialog`, `Drawer`, or `Toast` bubbles `animationend` and unmounts the overlay**. Conversely, if animations are disabled or interrupted, `animationend` never fires and the overlay freezes open.
  - [Toast.tsx](./src/lib/Toast/Toast.tsx#L93-L95) runs `useInterval` even while closed (`isOpen === false`) and does not pause auto-close on `:hover` / `:focus-within`.
- **Evergreen Native Solution**:
  - Keep `<dialog>` / `[popover]` mounted (natively `display: none` when closed) and animate entry + exit (including `::backdrop`) purely in CSS using `@starting-style` and `transition: ..., overlay var(--kg-time-sm) allow-discrete, display var(--kg-time-sm) allow-discrete;`.
  - Drive `Toast` auto-close via a CSS animation or Web Animations API (`element.animate()`) that pauses automatically on `:hover, :focus-within`, and retire `src/internal/Transitions/`.

---

### Pillar 2: Native Form Controls, Sizing & Constraint Validation

#### 2.1 Replace Marionette & Hidden-Input Workarounds
1. **`InputDateTime` ([src/lib/InputDateTime/InputDateTime.tsx](./src/lib/InputDateTime/InputDateTime.tsx#L71-L154))**:
   - Delete the hidden `<input type="text" value="T00:00">` marionette + dual sub-inputs (which broke `required`, `disabled`, `defaultValue`, `min`, `max`, and `step`). Render a single styled `<input type="datetime-local">` with `showPicker()` on icon click.
2. **`InputDate` ([src/lib/InputDate/InputDate.tsx](./src/lib/InputDate/InputDate.tsx#L83-L155))**:
   - Style the visible `<input type="date">` directly (matching `InputTime`), delete `labelRef.current.innerText` mutations and duplicate `<label htmlFor={id}>` nodes, move `showPicker()` from `onFocus` (which hijacks keyboard `Tab` traversal!) to icon/click interaction, and expose `step` and `list` (`<datalist>`).
3. **`InputColor` ([src/lib/InputColor/InputColor.tsx](./src/lib/InputColor/InputColor.tsx#L86-L170))**:
   - Delete [invertColor.ts](./src/lib/InputColor/invertColor.ts) (which crashes on non-6-char hex/named colors). Bind `--selected-color` via `useLocalTheme()` and compute contrasting text/icon color purely in CSS via **Relative Color Syntax**:
     ```css
     color: oklch(from var(--selected-color) clamp(0, (0.62 - l) * 9999, 1) 0 0);
     ```
   - Fix controlled `value` (stop passing `defaultValue` only and stop deferring `onChange` to `onBlur`), expose optional HTML `alpha` / `colorspace="display-p3"`, and progressively add a screen-picker button when `'EyeDropper' in window`.
4. **`InputFile` ([src/lib/InputFile/InputFile.tsx](./src/lib/InputFile/InputFile.tsx#L87-L132))**:
   - Style `<input type="file">` across the full control box with `::file-selector-button` so native OS file drag-and-drop works across the entire input (not just the `32×32` icon), stop forwarding invalid `value`/`defaultValue` props, display multi-file count + formatted byte sizes (`Intl.NumberFormat` `unit: 'byte'`), clear display state on `<form>` reset, and expose `capture` & `webkitdirectory`.
5. **`InputNumber` & `InputNumeric` ([InputNumber.tsx](./src/lib/InputNumber/InputNumber.tsx#L32-L135), [InputNumeric.tsx](./src/lib/InputNumeric/InputNumeric.tsx#L102-L165))**:
   - Delete module-scope `new Event('change_spinner')` in `InputNumber`; render real `<button type="button" tabIndex={-1} disabled={disabled || readOnly}>` spinner controls, wrap `stepUp()`/`stepDown()` in `try / catch`, and dispatch native bubbling `input`/`change` events synced with React so `<Form onChange>` fires.
   - Fix `InputNumeric` mobile keyboards (`inputMode="numeric"` for `natural`; omit restrictive `inputMode="decimal"` when `-` or `e` is required in `integer`/`floating`/`scientific` modes on iOS), include `pattern` in `hasValidators`, and fix direct `.value` DOM mutation in `ArrowUp`/`ArrowDown`.
6. **`InputPassword` ([InputPassword.tsx](./src/lib/InputPassword/InputPassword.tsx#L120-L147))**:
   - Replace `<label tabIndex={-1} onClick={...}>` with an accessible `<button type="button" aria-label={...} aria-pressed={...}>`, set `spellCheck={false}` and `autoCapitalize="none"` when unmasked, and suppress duplicate Edge `::-ms-reveal`.

#### 2.2 Intrinsic Sizing (`field-sizing: content`) & Modern `<Select>`
- **`Textarea`, `InputText`, `InputTime`, `Pagination`**:
  - Support CSS `field-sizing: content` (paired with `min-block-size: calc(var(--rows) * 1lh)` on `Textarea` via `useLocalTheme()`, and automatic AM/PM + seconds width on `InputTime` instead of clipping at `5ch`).
  - Remove selection-hijacking `onSelect` (`readOnly && event.target.select()`) where CSS `user-select: all` is already applied, and expose `<datalist>` (`list`), `enterKeyHint`, `dir`, `autoCapitalize`, and `multiple` (for `type="email"`).
- **`Select` ([src/lib/Select/Select.tsx](./src/lib/Select/Select.tsx#L39-L130))**:
  - Restore `size` to native HTML `<select size>` (visible rows), expose `autoComplete` and `HTMLSelectElement.showPicker()`, style `<select> hr` dividers in `styles.css`, and progressively enhance single-select dropdown styling with `@supports (appearance: base-select)` (`appearance: base-select`, `::picker(select)`, `::picker-icon`).

#### 2.3 `<Form>`, Async `AbortController` Validation & Group Semantics
- **`Form` ([src/lib/Form/Form.tsx](./src/lib/Form/Form.tsx#L75-L138)) & [getFormState.ts](./src/internal/inputs/getFormState.ts#L3-L12)**:
  - Pass `(event.nativeEvent as SubmitEvent).submitter` to `new FormData(form, submitter)` and preserve multi-value checkboxes / `<select multiple>` using `FormData.getAll(key)`.
  - Defer `getFormState` in `handleReset` via `queueMicrotask` so `onReset` receives post-reset values rather than stale pre-reset values.
  - Remove invalid `autoFocus={true}` from `<form>` and respect `method="dialog"` / `action` when `onSubmit` is not overriding native behavior.
- **`useValidation` ([src/internal/inputs/useValidation.ts](./src/internal/inputs/useValidation.ts#L48-L130)) & Form Reset**:
  - Replace `awesome-debounce-promise` with `setTimeout` + **`AbortController`**, passing `{signal: AbortSignal}` to `ValidatorFn`, aborting superseded/unmounted validations, and blocking validity while `ValidationState.inProgress` is pending.
  - Replace `validation?.constructor.name === 'AsyncFunction'` (line 94) with runtime `result instanceof Promise` detection so standard promise-returning functions work.
  - Call `checkValidity()` quietly during `onInput` typing and `reportValidity()` on `onBlur`/submit, add `:user-valid` alongside `:user-invalid`, and remove `:focus`/`:hover` gates on `:--invalidSelector` across input stylesheets so invalid borders persist after blur.
  - Listen to native `input.form?.addEventListener('reset', ...)` in [useHandleFormReset.ts](./src/internal/inputs/useHandleFormReset.ts#L8-L13) and clear `input.setCustomValidity('')` on reset; avoid module-scope `new Event('change')` and self-triggering double validation in [useRevalidateOnFormChange.ts](./src/internal/inputs/useRevalidateOnFormChange.ts#L4-L24).
- **`FormField`, `InputGroup`, `InputCheckbox`, `InputRadio`, `InputRange`**:
  - Use CSS `:has(:required)` and `:has(:disabled)` in [FormField.module.css](./src/lib/FormField/FormField.module.css) instead of JS child prop inspection, and merge rather than overwrite `aria-describedby`.
  - Rely on native `<fieldset disabled onChange={onChange}>` in [InputGroup.tsx](./src/lib/InputGroup/InputGroup.tsx#L69-L100) instead of `cloneElement` clobbering child `onChange` / `required` props; omit empty `<legend>` when `label` is unset.
  - Use native CSS `:indeterminate` in [InputCheckbox.module.css](./src/lib/InputCheckbox/InputCheckbox.module.css#L58-L63) instead of sticky `classes.indeterminate`, wire `useValidation` in [InputRadio.tsx](./src/lib/InputRadio/InputRadio.tsx#L43-L46) (fixing hardcoded `red`), and move `<LocalRoot>` to `InputRange`'s outer wrapper so `<output htmlFor={inputId}>` works natively (fixing `value={0}` displaying `50` at [InputRange.tsx](./src/lib/InputRange/InputRange.tsx#L168)).

---

### Pillar 3: Component-Responsive CSS, Layout, Scroll Timelines & Rendering Performance

#### 3.1 Container Queries (`@container`, `100cqi`), Real CSS Grid / `subgrid` & `aspect-ratio`
- **`Carousel` ([Carousel.module.css](./src/lib/Carousel/Carousel.module.css#L38), [useResponsiveWidth.ts](./src/lib/Carousel/useResponsiveWidth.ts))**:
  - Set `container-type: inline-size` on `.carousel` and compute `--translate: calc(100cqi / (2 * tan(pi / var(--cells-amount))))` directly in CSS—deleting `useResponsiveWidth.ts` and `useResizeObserverNew.ts` (`getBoundingClientRect()` layout thrashing) while keeping `useLocalTheme()` for `--rotations`, `--cells-amount`, `--aspect-ratio`, and `--width`.
  - Make `<Dots>` interactive `<button type="button">`s, add `type="button"` and `aria-label` to prev/next buttons, fix `handleRotate` not calling `onRotate` ([useCarouselRotation.ts](./src/lib/Carousel/useCarouselRotation.ts#L29-L31)), pause auto-rotation under `prefers-reduced-motion: reduce` and `:hover`/`:focus-within`, and fix SSR crashes in [useIsInViewport.tsx](./src/internal/hooks/useIsInViewport.tsx#L8) and [useDocumentVisible.ts](./src/internal/hooks/useDocumentVisible.ts#L5) (`useSyncExternalStore`).
- **Component-Level `@container` Queries**:
  - Convert viewport `@media (--viewport-*)` rules in `Audio`, `Video`, `Card`, `Actions` (`ActionButton`), and `Navigation` (`NavPanel`) to `@container` queries so components adapt to narrow sidebars, cards, and popovers.
- **`Layout` (`Grid`, `Row`, `Col`) ([Layout.module.css](./src/lib/Layout/Layout.module.css#L20-L115))**:
  - Replace Flexbox 5-variable gap math with native **CSS Grid** (`display: grid; grid-template-columns: repeat(var(--base), minmax(0, 1fr)); gap: var(--gap)`), add `container-type: inline-size` on `.grid` so nested grids respond to their slot width, and support `subgrid` row alignment for `Card` grids.
- **Native `aspect-ratio` in `Iframe`, `Card`, `Picture`, `Video`**:
  - Replace `Iframe`'s broken mobile `padding-top: %` `.ratioContainer` hack ([Iframe.module.css](./src/lib/Iframe/Iframe.module.css#L6-L26)), `Card`'s invalid `calc(auto / 2)` ([Card.module.css](./src/lib/Card/Card.module.css#L37)), `Video`'s `calc(100% / undefinedpx)` ([Video.module.css](./src/lib/Video/Video.module.css#L18)), and `Picture`'s unwired `--width` with native CSS `aspect-ratio`.

#### 3.2 `VirtualList` & `Tabs` Off-Main-Thread Rendering
> *Note*: `DataTable` rendering, scroll shadows, and `useLocalTheme` hoisting tasks live in [DATATABLE_NATIVE_APIS_PLAN.md](./DATATABLE_NATIVE_APIS_PLAN.md).

- **`Tabs` ([src/lib/Tabs/Tabs.tsx](./src/lib/Tabs/Tabs.tsx#L97-L135))**:
  - Replace `useIsOverflow` (`use-debounce`) with a CSS `animation-timeline: scroll(inline)` overflow fade + `scrollbar-width: none`.
  - Keep inactive `<Tab>` panels mounted with **`hidden="until-found"`** + native `onBeforeMatch` (preserving form inputs and unlocking browser `Cmd+F` search into hidden tabs!), add full WAI-ARIA `tablist`/`tab`/`tabpanel` + roving arrow-key focus, wrap tab switches in optional `document.startViewTransition()`, and fix invalid `calc(100% * 1px)` width math ([Tabs.module.css](./src/lib/Tabs/Tabs.module.css#L3-L8)).
- **`VirtualList` ([src/lib/VirtualList/VirtualList.tsx](./src/lib/VirtualList/VirtualList.tsx))**:
  - Offer a pure-CSS `content-visibility: auto; contain-intrinsic-size: auto calc(var(--average-item-height) * 1px)` mode (preserving native `Cmd+F` Find-in-Page and variable item heights with zero scroll JS) alongside `renderItem` lazy virtualization for 100k-row datasets.

#### 3.3 Typography, Lists, Generated-Content Alt Text, Accessibility & Logical CSS
- **`Text` ([src/lib/Text/Text.module.css](./src/lib/Text/Text.module.css))**:
  - Replace Flexbox/counter `<li>` rules (lines 221–281, which collapse inline spaces around `<strong>`/`<a>` and break `<ol start reversed type>`) with native **`display: list-item` + `li::marker`**.
  - Add **`text-wrap: balance`** on `h1`–`h6`, `blockquote`, and `figcaption`, and **`text-wrap: pretty`** on paragraphs.
  - Fix `<H1 anchor="...">`–`<H6 anchor="...">` ([Headers.tsx](./src/lib/Text/Headers.tsx#L26-L41)) to set `id={id ?? anchor}` + `scroll-margin-block-start` and reveal anchor links on `:focus-visible`.
  - Fix `<Pre>` font family (`var(--kg-font-family-monospace)`) and silence decorative pseudo-elements in `<Pre>`, `<Ins>`, and `Breadcrumbs` using CSS alt-text syntax: `content: "/" / "";`.
- **Composited Animations, High-Contrast & RTL Logical Properties**:
  - Replace main-thread `background-position-x` animation in [Skeleton.module.css](./src/lib/Skeleton/Skeleton.module.css#L19-L44) with a composited `transform: translateX(...)` shimmer (and fix missing `@keyframes loading` in [Audio.module.css](./src/lib/Audio/Audio.module.css#L110)).
  - Add `@media (forced-colors: active)` outlines/indicators for custom `appearance: none` checkboxes, radios, sliders, and borderless dialogs/toasts. *(Any `--kg-*` token or `color-scheme` / `light-dark()` theme additions remain strictly gated on maintainer theming decisions.)*
  - Migrate physical directional CSS (`left`, `right`, `margin-left`, `padding-right`, `border-left`, `text-align: right`) across `.module.css` files to **CSS Logical Properties** (`inset-inline-*`, `margin-inline-*`, `padding-inline-*`, `border-inline-*`, `text-align: end`).

---

### Pillar 4: Localization (`Intl`), Media, Speech & Embeds

#### 4.1 Zero-Bundle `Intl` & Unicode Regional Indicators
1. **`Flag` ([src/lib/Flag/Flag.tsx](./src/lib/Flag/Flag.tsx#L35))**:
   - Delete 255-line [flagsDictionary.ts](./src/lib/Flag/flagsDictionary.ts) and compute flag glyphs in 1 line via `String.fromCodePoint(...countryCode.toUpperCase().split('').map(c => 0x1F1A5 + c.charCodeAt(0)))`, adding `role="img"`, `aria-label={countryName}`, and optional `locale` prop.
2. **`src/internal/locale` ([currencyCodes.ts](./src/internal/locale/currencyCodes.ts), [units.ts](./src/internal/locale/units.ts), [countryCodes.ts](./src/internal/locale/countryCodes.ts), [languageCodes.ts](./src/internal/locale/languageCodes.ts))**:
   - Replace 617 lines of compiled runtime TS `enum` objects with zero-cost TypeScript union types (including compound `${Unit}-per-${Unit}` and full BCP 47 language tags + `Intl.Locale` in `Locale`) backed by runtime **`Intl.supportedValuesOf('currency' | 'unit' | 'timeZone' | 'calendar')`**.
   - Rewrite [useBrowserLocale.ts](./src/internal/locale/useBrowserLocale.ts#L8-L15) with `useSyncExternalStore` subscribed to `window`'s `'languagechange'` event and `navigator.languages`.
3. **`DateTime`, `Number*`, `Name*`**:
   - `DateTime`: Render `<time dateTime={date.toISOString()}>`, fix dead `classes.number` -> `classes.dateTime`, memoize `Intl.DateTimeFormat`, guard invalid `NaN` dates, and expose `dateStyle`, `timeStyle`, `dayPeriod`, `fractionalSecondDigits`, and `formatRange()`.
   - `Number*`: Render `<data value={String(value)}>`, fix `value={0}` rendering raw `0` (`value !== undefined && value !== null`), remove default `significant: {minimum: 1, maximum: 21}` so ISO 4217 currency decimals (`$12.50`, `¥100`) work natively, enable compact notation on `NumberCurrency`, and expose `Intl.NumberFormat` v3 (`signDisplay: 'negative'`, `trailingZeroDisplay`, `roundingMode`, `useGrouping` string modes, `formatRange()`).
   - `Name*`: Fix `forwardRef<HTMLSpanElement>`, enable `style` (`long` | `short` | `narrow`) on `NameRegion` and `NameLanguage`, accept full BCP 47 tags + `languageDisplay`, and consider `Intl.RelativeTimeFormat` / `Intl.ListFormat` additions.

#### 4.2 Native Media Lifecycle, Media Session, Wake Lock, Speech & Images
1. **`MediaEmbeds`, `Audio` & `Video`**:
   - Replace `setInterval(..., 1000)` in [useTime.ts](./src/internal/MediaEmbeds/useTime.ts#L20-L31) with native `onTimeUpdate`, `onDurationChange`, `onEnded`, and `onVolumeChange` events, and handle `.play()` Promise rejections in [usePlay.ts](./src/internal/MediaEmbeds/usePlay.ts#L47).
   - Format media timestamps with **`Intl.DurationFormat` (`style: 'digital'`)** in [getFormattedTime.ts](./src/internal/MediaEmbeds/getFormattedTime.ts#L1-L9) (fixing `59.6s` -> `"00:60"` and `>= 1h` formatting, and deleting the duplicate helper in `Video.tsx`), and parse filenames via `new URL()` + `decodeURIComponent()` in [getFileName.ts](./src/internal/MediaEmbeds/getFileName.ts#L2-L5).
   - Integrate **`navigator.mediaSession`** (`MediaMetadata` + play/pause/seek handlers) in `Audio` and `Video`, and **`navigator.wakeLock.request('screen')`** during active `Video` and `TextToSpeech` playback.
   - In `Video`: default `playsInline = true`, support `<track>` subtitles/captions, check `document.pictureInPictureEnabled` + toggle `document.exitPictureInPicture()`, request fullscreen on the player container (with `exitFullscreen()` toggle), set `controlsList="nodownload"` when `showDownload={false}`, reveal controls on `:focus-within`, wire `playbackRate` (`writing-mode: sideways-lr`), and add `type="button"` + `aria-label`s across media buttons.
2. **`TextToSpeech` ([useSpeechSynth.ts](./src/lib/TextToSpeech/useSpeechSynth.ts), [TextToSpeech.tsx](./src/lib/TextToSpeech/TextToSpeech.tsx))**:
   - Fix `aria-labelledby` / `aria-label` and `type="button"` on controls, remove dead CSS `speak: never`, accept full BCP 47 `language` tags + `rate`/`pitch`/`voice` (`speechSynthesis.getVoices()` + `voiceschanged`), segment long passages with **`Intl.Segmenter`** (`granularity: 'sentence'`), and highlight spoken words via `utterance` `boundary` events + **`CSS.highlights` (CSS Custom Highlight API)**.
3. **`Picture`, `Iframe` & `Notification`**:
   - `Picture`: Forward/expose `decoding="async"`, `fetchPriority`, `crossOrigin`, and `referrerPolicy` onto `<img>`, call `img.decode()` before fade-in, and default `sizes="auto"` when `loading="lazy"` and `slotWidth` is omitted.
   - `Iframe`: Default `loading = 'lazy'`, add `'clipboard-read'` and modern Permissions-Policy directives, and expose optional `credentialless`.
   - `Notification`: Guard `'Notification' in window` (preventing iOS Safari `TypeError`), deduplicate/replace active notifications natively via `NotificationOptions.tag`, wire `click`/`error` events, and track live permission state via **`navigator.permissions.query({name: 'notifications'})`**.

---

## 4. Phased Implementation Plan & Token-Saving Model Routing

### Token-Optimization Strategy (Google Antigravity Models)

Reasoning tokens are billed as output tokens, and every agent turn re-sends the active conversation history. Matching each task group to the **lightest model + thinking level** that succeeds on the first pass avoids burning frontier quota (`Gemini Carbon (High)`) on well-specified execution:

| Model & Thinking Level | Role & Token Profile | When to Use in This Plan |
| :--- | :--- | :--- |
| **`Gemini Helium (Low)`** | Ultra-low thinking & output tokens; fastest execution | Mechanical TS prop forwarding, semantic HTML swaps, CSS Logical Properties / `@container` sweeps, lint/style fixes, verification runs |
| **`Gemini Helium (Medium)`** | Compact reasoning + lean output tokens; great for isolated component subagents | Self-contained single-component refactors (`InputCheckbox`, `Select`, `Flag`, `DateTime`, `Number*`) where target markup is already specified |
| **`Gemini Hydrogen (Medium)`** | Reliable everyday multi-file executor at moderate token cost | Multi-file feature wiring with clear browser API contracts (`InputDateTime`/`InputDate`/`InputColor`/`InputFile`, Media events, `TextToSpeech`, `Notification`) |
| **`Gemini Neon (Medium)`** | Strong CSS/DOM/async reasoning in a single direct loop without handoff overhead | Tricky CSS/DOM & multi-file mechanics (`Menu`/`Tooltip` CSS Anchor Positioning, `<dialog closedby>` + `@starting-style`, `AbortController` validation, CSS Grid/`subgrid` + 3D `100cqi`) |
| **`Gemini Neon (High)`** | Deeper single-agent reasoning budget | **Escalation only** — switch temporarily only if `Neon (Medium)` hits a subtle browser/layout edge case |
| **`Gemini Carbon` / `Orchestrator`** | Frontier reasoning / multi-model planner-executor handoff (heavy token burn) | **Avoid for implementation** — `Carbon` and `Orchestrator` coordination overhead burn disproportionate quota |

#### 5 Execution Rules to Minimize Token Burn
1. **One Task Group per Fresh Chat (or `/compact` between groups)**: Never run an entire phase in one long conversation—re-sending 60k+ tokens of prior diffs and Vitest logs on every tool call dominates token cost.
2. **Stick to Direct Single Models (Skip `Orchestrator`)**: Direct models (`Helium`, `Hydrogen`, `Neon (Medium)`) avoid planner-to-executor context duplication and extra orchestration turns.
3. **Targeted Test Runs During Iteration**: Run `pnpm vitest run --config=vitest.config.ts src/lib/<Component>/<Component>.test.tsx` while iterating; run full `pnpm test` / `pnpm test:storybook` / `pnpm build:docs` only once at each phase gate on `Gemini Helium (Low)`.
4. **Keep `NATIVE_BROWSER_APIS_PLAN.md` as the Prompt Anchor**: Point the agent directly to the specific Task Group ID below (e.g., *"Execute Task Group 2B from `NATIVE_BROWSER_APIS_PLAN.md`"*), skipping repeated codebase rediscovery reads.
5. **Drop Thinking Level Before Dropping Quality**: `Neon (Medium)`, `Hydrogen (Medium)`, and `Helium (Low)` save substantial chain-of-thought output tokens compared to `(High)` / `(XHigh)` because the architectural decisions are already written down in this document.

---

### Summary Matrix: Task Groups & Recommended Models

| Task Group | Scope | Complexity | Recommended Model | Backup / Escalation |
| :--- | :--- | :--- | :--- | :--- |
| **1A** | `Menu` & `Tooltip`: Popover API + CSS Anchor Positioning (`@floating-ui/react-dom` removal) | High | **`Gemini Neon (Medium)`** | `Gemini Neon (High)` |
| **1B** | `Dialog`, `Drawer`, `Toast`: Top Layer `<dialog>`/`popover`, `closedby`, `@starting-style`, drop `Portal` & `Transitions` | Medium-High | **`Gemini Neon (Medium)`** | `Gemini Neon (High)` |
| **1C** | `Button`, `Actions`: Declarative `popoverTarget`/`commandFor`/`formMethod` props, `type="button"`, delete `useDetectBrowser` | Low | **`Gemini Helium (Low)`** | `Gemini Helium (Medium)` |
| **2A** | Validation Core & `Form`: `AbortController` (`awesome-debounce-promise` removal), `reset` cleanup, `FormData` `submitter` | Medium-High | **`Gemini Neon (Medium)`** | `Gemini Neon (High)` |
| **2B** | Complex Input Rewrites: `InputDateTime` (`datetime-local`), `InputDate`, `InputColor` (Relative Color + `EyeDropper`), `InputFile` | Medium | **`Gemini Hydrogen (Medium)`** | `Gemini Neon (Low)` |
| **2C** | Sizing, `Select` & Standard Inputs: `field-sizing: content`, `base-select`, `InputRange` `<output htmlFor>`, `InputNumber`/`Numeric`/`Password`/`Checkbox`/`Radio`/`Group`/`FormField` | Low-Medium | **`Gemini Helium (Medium)`** | `Gemini Hydrogen (Low)` |
| **3A** | Layout & 3D Geometry: `Layout/Grid` -> CSS Grid + `subgrid` + `@container` + `<footer>`; `Carousel` -> `100cqi` + `inert` | Medium-High | **`Gemini Neon (Medium)`** | `Gemini Neon (High)` |
| **3B** | `Tabs` & `VirtualList`: `Tabs` (`use-debounce` removal, `animation-timeline: scroll(inline)`, `hidden="until-found"`, WAI-ARIA, View Transitions); `VirtualList` `content-visibility: auto` | Medium | **`Gemini Hydrogen (Medium)`** | `Gemini Neon (Low)` |
| **3C** | Semantic HTML, Typography & Logical CSS Sweep: `Text` (`::marker`, `text-wrap`), `Card`, `Navigation`, `Breadcrumbs`, `Pagination`, `Figure`, `Iframe`, `Skeleton`, `@container` & RTL logical props | Low (High Volume) | **`Gemini Helium (Low)`** | `Gemini Helium (Medium)` |
| **4A** | Zero-Bundle `Intl` & Data Elements: `Flag` (`flagsDictionary` removal), `src/internal/locale/*` (`Intl.supportedValuesOf`), `DateTime` (`<time>`), `Number*` (`<data>`), `Name*` | Low-Medium | **`Gemini Helium (Medium)`** | `Gemini Hydrogen (Low)` |
| **4B** | Media, Wake Lock & Speech: `MediaEmbeds` events + `Intl.DurationFormat`, `Audio`/`Video` (`mediaSession`, `wakeLock`, `<track>`, `playsInline`), `TextToSpeech` (`Segmenter` + `CSS.highlights`), `Picture`, `Notification` | Medium | **`Gemini Hydrogen (Medium)`** | `Gemini Neon (Low)` |
| **Gate** | Phase Verification, Stylelint/ESLint auto-fixes, MDX formatting, build & Chrome MCP smoke check | Low | **`Gemini Helium (Low)`** | `Gemini Hydrogen (Low)` |

---

### Phase 1 — Top Layer, CSS Anchor Positioning & Dependency Pruning

#### Task Group 1A — Popover API + CSS Anchor Positioning (`Menu`, `Tooltip`)
- **Recommended Model**: **`Gemini Neon (Medium)`** *(Why: Direct single-agent reasoning handles `position-area`, `position-try-fallbacks`, `anchor-size()`, and `<Arrow>` geometry cleanly without Orchestrator handoff overhead.)*
- **Scope**: `Menu`, `Tooltip`, `package.json` (`@floating-ui/react-dom` removal).
- **Deliverables**:
  1. Migrate `Menu` to in-place `<menu popover="auto">` and `Tooltip` to in-place `<div role="tooltip" popover="hint">` inside `<Provider>`, inheriting `--kg-*` directly from `css-vars-hook` (`RootThemeProvider`) without `<Portal>` or `useRootTheme()`, and removing `Tooltip`'s WAI-ARIA-violating `useFocusTrap`.
  2. Replace `@floating-ui/react-dom` with CSS Anchor Positioning (`anchor-name` bound cleanly via `useLocalTheme()`, `position-area`, `position-try-fallbacks: flip-block, flip-inline`, `inline-size: anchor-size(inline-size)`) and remove `@floating-ui/react-dom` from `package.json`.

#### Task Group 1B — Top-Layer Modals, `<output>` Toasts & Discrete CSS Transitions (`Dialog`, `Drawer`, `Toast`)
- **Recommended Model**: **`Gemini Neon (Medium)`** *(Why: Cohesive lifecycle refactor across Top Layer `closedby`, `onClose`, and `@starting-style` + `overlay` discrete exit transitions; moderate thinking budget prevents `animationend` / state-sync regressions.)*
- **Scope**: `Dialog`, `Drawer`, `Toast`, `Portal` *(remove)*, `Transitions` *(remove)*, `useFocusTrap` *(remove)*, `useDismiss` *(remove)*.
- **Deliverables**:
  1. Migrate `Drawer` to in-place `<dialog>` (`showModal()` + `::backdrop` + `closedby="any"`) and `Toast` to in-place `<output popover="manual">` (`role="alert"` for error/warning) with a `:hover, :focus-within`-pausable CSS/WAAPI auto-close timer.
  2. Migrate `Dialog`, `Drawer`, `Menu`, `Tooltip`, and `Toast` entry/exit animations to `@starting-style` + `transition-behavior: allow-discrete` + `overlay`, replace `Dialog` JS `body.classList` scroll lock with `:root:has(dialog:modal) { overflow: hidden; scrollbar-gutter: stable; }`, link `<H3>` via `aria-labelledby`, and delete `Portal`, `Transitions`, `useFocusTrap`, and `useDismiss`.

#### Task Group 1C — Declarative Trigger Attributes & Internal Hook Cleanup (`Button`, `Actions`, `useDetectBrowser`)
- **Recommended Model**: **`Gemini Helium (Low)`** *(Why: Pure mechanical prop-type additions, valid HTML tag fix, and dead-file cleanup—minimum possible token footprint.)*
- **Scope**: `Button`, `src/internal/Actions/*`, `useDetectBrowser` *(remove)*.
- **Deliverables**:
  1. Replace invalid inner `<div>` in `Button` with conditional `<span>`, expose `popoverTarget`, `popoverTargetAction`, `command`, `commandFor`, `formMethod`, `formNoValidate`, `name`, `value`, and `autoFocus`.
  2. Add `type="button"` (and `<a>` support for `ActionTypes.link`) to `ActionButton`, stop re-exporting `mockActions.ts` (`storybook/test`) from the runtime `Actions/index.ts` barrel, and delete `useDetectBrowser.ts`.

---

### Phase 2 — Native Form Controls, `AbortController` Validation & Input Polish

#### Task Group 2A — `AbortController` Validation Core & `<Form>` Lifecycle
- **Recommended Model**: **`Gemini Neon (Medium)`** *(Why: Shared foundation across 14 input components; getting `AbortSignal` cancellation, runtime `Promise` checks, and `reset` microtask timing right in one pass saves massive downstream rework.)*
- **Scope**: `src/internal/inputs/*`, `Form`, `package.json` (`awesome-debounce-promise` removal).
- **Deliverables**:
  1. Replace `awesome-debounce-promise` in `useValidation.ts` with `setTimeout` + `AbortController` (`AbortSignal` passed to `ValidatorFn`), replace `constructor.name === 'AsyncFunction'` with runtime `result instanceof Promise` detection, keep validity blocked during `inProgress`, and remove `awesome-debounce-promise` from `package.json`.
  2. Switch `onInput` validation to quiet `checkValidity()` (reserving `reportValidity()` for `onBlur`/submit), add `:user-valid` and persistent (non-`:focus`-gated) `:user-invalid` rules, listen to native `input.form?.addEventListener('reset', ...)` to clear `setCustomValidity('')`, eliminate module-scope `new Event('change')` in `useRevalidateOnFormChange.ts`, and upgrade `Form.tsx` (`new FormData(form, submitter)`, `FormData.getAll()`, `queueMicrotask` on `reset`, remove `autoFocus={true}`).

#### Task Group 2B — Native Picker & File Input Rewrites (`InputDateTime`, `InputDate`, `InputColor`, `InputFile`)
- **Recommended Model**: **`Gemini Hydrogen (Medium)`** *(Why: Four medium-sized component rewrites with crystal-clear native HTML/CSS targets.)*
- **Scope**: `InputDateTime`, `InputDate`, `InputColor`, `InputFile`.
- **Deliverables**:
  1. Rewrite `InputDateTime` as a single native `<input type="datetime-local">` (deleting the 90-line marionette `<input type="text">` and restoring `required`, `disabled`, `defaultValue`, `min`, `max`, `step`).
  2. Rewrite `InputDate` as a directly styled visible `<input type="date">` (`showPicker()` on click instead of `onFocus`, removing `innerText` mutations and duplicate `<label>`s).
  3. Upgrade `InputColor` to bind `--selected-color` via `useLocalTheme()` + CSS Relative Color Syntax (`oklch(from var(--selected-color) ...)`—deleting `invertColor.ts`), fix controlled `value` and `onInput`/`onChange` semantics, and add progressive `window.EyeDropper` + `alpha`/`colorspace`.
  4. Restyle `InputFile` across the full control box via `::file-selector-button` (enabling full-box native OS drag-and-drop), remove invalid `value`/`defaultValue` forwarding, format multi-file counts/byte sizes, and expose `capture` & `webkitdirectory`.

#### Task Group 2C — Intrinsic Sizing (`field-sizing: content`), `<Select>` & Standard Inputs
- **Recommended Model**: **`Gemini Helium (Medium)`** *(Tip: Fan out across 2–3 parallel `Helium (Medium)` subagents by component subset to keep context tiny.)*
- **Scope**: `Select`, `Textarea`, `InputTime`, `InputText`, `InputRange`, `InputNumber`, `InputNumeric`, `InputPassword`, `InputCheckbox`, `InputRadio`, `FormField`, `InputGroup`.
- **Deliverables**:
  1. Add `field-sizing: content` (`Textarea` with `lh` min-height, `InputTime` fixing 12h AM/PM clipping, `InputText`, `Select`), restore `<Select size>` to native HTML row count, add `autoComplete`, `showPicker()`, `<select> hr` styling, and `@supports (appearance: base-select)`.
  2. Move `InputRange`'s `LocalRoot` (`useLocalTheme`) to the outer wrapper so `<output htmlFor={inputId}>` works natively and fix `value={0}` midpoint fallback.
  3. Replace `InputNumber`'s module-scope `'change_spinner'` event with real `<button type="button">` spinners + `readOnly` guards + native bubbling events; fix `InputNumeric` iOS `inputMode` per mode & `pattern` validation; change `InputPassword` reveal toggle to `<button type="button" aria-label aria-pressed>`; switch `InputCheckbox` to CSS `:indeterminate`; wire validation in `InputRadio`; use CSS `:has(:required)`/`:has(:disabled)` in `FormField`; and use native `<fieldset disabled onChange>` in `InputGroup`.

---

### Phase 3 — Component-Responsive CSS, Layout Grid/Subgrid, `Tabs` & `VirtualList`

#### Task Group 3A — Native CSS Grid / `subgrid` Layout & `Carousel` `100cqi` Geometry
- **Recommended Model**: **`Gemini Neon (Medium)`** *(Why: 12-column CSS Grid/`subgrid` migration and 3D `preserve-3d` container-query containment rules benefit from accurate spatial CSS reasoning.)*
- **Scope**: `Layout/*`, `Carousel`, `useIsInViewport`, `useDocumentVisible`. *(Note: `useResizeObserverNew` remains used by `DataTable` and is upgraded in [DATATABLE_NATIVE_APIS_PLAN.md](./DATATABLE_NATIVE_APIS_PLAN.md)).*
- **Deliverables**:
  1. Migrate `Layout` (`Grid`, `Row`, `Col`) from Flexbox 5-variable `calc()` math to native CSS Grid + `subgrid` + `container-type: inline-size` (`@container`) + semantic `<footer>` in `Layout/Footer.tsx`.
  2. Replace `Carousel` JS `ResizeObserver` (`useResponsiveWidth.ts`) with `container-type: inline-size` + `100cqi` (keeping `useLocalTheme()` for `--rotations`, `--cells-amount`, `--aspect-ratio`, `--width`), add `inert` on non-visible 3D slides, convert `<Dots>` to `<button type="button">`s, fix `onRotate` callback & `prefers-reduced-motion` auto-rotate guard, and make `useIsInViewport` / `useDocumentVisible` (`useSyncExternalStore`) SSR-safe.

#### Task Group 3B — `Tabs` & `VirtualList` Rendering & Scroll-Driven Animations
- **Recommended Model**: **`Gemini Hydrogen (Medium)`** *(With `DataTable` extracted to [DATATABLE_NATIVE_APIS_PLAN.md](./DATATABLE_NATIVE_APIS_PLAN.md), `Tabs` + `VirtualList` is a focused, medium-scope group well suited to `Hydrogen (Medium)`.)*
- **Scope**: `Tabs/*`, `VirtualList/*`, `useIsOverflow` *(remove)*, `package.json` (`use-debounce` removal).
- **Deliverables**:
  1. Replace `Tabs` `useIsOverflow` (`use-debounce`) with CSS `animation-timeline: scroll(inline)` + `scrollbar-width: none` (removing `use-debounce` from `package.json`), keep inactive panels mounted via `hidden="until-found"` + `onBeforeMatch`, add WAI-ARIA `tablist`/`tab`/`tabpanel` + roving arrow keys + optional `document.startViewTransition()`, and fix `calc(100% * 1px)`.
  2. Add zero-JS `content-visibility: auto; contain-intrinsic-size: auto ...` mode (and lazy `renderItem` option) to `VirtualList`.

#### Task Group 3C — Typography, Semantic Landmarks, `@container` Breakpoints & Logical CSS Sweep
- **Recommended Model**: **`Gemini Helium (Low)`** *(Why: High-volume, deterministic CSS and semantic HTML upgrades—`Helium (Low)` executes these rapidly at a fraction of `Neon`/`Carbon` token cost.)*
- **Scope**: `Text`, `Card`, `Navigation`, `Breadcrumbs`, `Pagination`, `Figure`, `Iframe`, `Skeleton`, and cross-library `.module.css` logical properties.
- **Deliverables**:
  1. Upgrade `Text` (`li::marker`, `text-wrap: balance` / `pretty`, heading `id` + `scroll-margin-block-start` + `:focus-visible` anchor, monospace `<Pre>`, `content: ... / ""` alt text).
  2. Convert `Breadcrumbs` & `Pagination` to `<nav aria-label="..."><ol><li>` + `aria-current="page"` (`<form>` page jump + `field-sizing: content` in `Pagination`), `Card` to `<article>` + conditional `<footer>` + `aspect-ratio` + `@container`, `Navigation` to `<header>`/`<nav>` + `useId()` `popover="auto"` mobile drawer (fixing hardcoded `id="foo"`) + `@container`, `Figure` to single `<figure>` with logical `margin-inline`, `Iframe` to single `LocalRoot` with CSS `aspect-ratio` + default `loading="lazy"`, and `Skeleton` to composited `transform` shimmer.
  3. Sweep remaining `@media (--viewport-*)` component rules (`Actions`, `Audio`, `Video`) to `@container`, add `@media (forced-colors: active)` outlines, and migrate physical `left`/`right`/`margin-left` rules to CSS Logical Properties (`pnpm fix:style`).

---

### Phase 4 — Zero-Bundle `Intl`, Media Session, Wake Lock & Speech Highlights

#### Task Group 4A — Zero-Bundle `Intl`, Unicode Flags & `<time>` / `<data>` Semantics
- **Recommended Model**: **`Gemini Helium (Medium)`** *(Why: Clean, isolated TypeScript & `Intl` formatting changes with fast unit tests.)*
- **Scope**: `Flag`, `src/internal/locale/*`, `DateTime`, `Number/*`, `Name/*`.
- **Deliverables**:
  1. Delete `flagsDictionary.ts` (255 lines) in favor of 1-line Unicode Regional Indicator `String.fromCodePoint()` math in `Flag` (+ `role="img"`, `aria-label`, `locale` prop).
  2. Convert 617 lines of compiled runtime `enum`s in `src/internal/locale/*` to zero-cost TS union types (supporting compound `-per-` units, regional BCP 47 tags, and `Intl.Locale`) + runtime `Intl.supportedValuesOf()`, and rewrite `useBrowserLocale` with `useSyncExternalStore` on `window` `'languagechange'` + `navigator.languages`.
  3. Switch `DateTime` to `<time dateTime>` (fixing `classes.dateTime`, `NaN` guard, memoization, `dateStyle`/`timeStyle`/`formatRange`), `Number*` to `<data value>` (fixing `value={0}` raw `0` bug and default `significant` digits clobbering ISO 4217 currency decimals, unlocking `Intl.NumberFormat` v3 & `formatRange`), and `Name*` (`HTMLSpanElement` ref, `region`/`language` `style`, full BCP 47 tags).

#### Task Group 4B — Native Media Lifecycle, Media Session, Wake Lock, Speech & Images
- **Recommended Model**: **`Gemini Hydrogen (Medium)`** *(Escalation: switch to `Gemini Neon (Low)` only if `CSS.highlights` `TreeWalker` character-offset range math needs tuning.)*
- **Scope**: `src/internal/MediaEmbeds/*`, `Audio`, `Video`, `TextToSpeech`, `Picture`, `Notification`.
- **Deliverables**:
  1. Replace `useTime.ts` `setInterval` with native `onTimeUpdate`, `onDurationChange`, `onEnded`, and `onVolumeChange` + `.play().catch(...)` handling; replace `getFormattedTime` math (and `Video.tsx` duplicate) with `Intl.DurationFormat` (`style: 'digital'`); parse filenames via `new URL()` in `getFileName.ts`; and fix missing `@keyframes loading` in `Audio.module.css`.
  2. Add `navigator.mediaSession` (`Audio`, `Video`) and `navigator.wakeLock` (`Video`, `TextToSpeech`), plus `Video` `playsInline = true`, `<track>` captions, `document.pictureInPictureEnabled` guard + exit toggle, container fullscreen toggle, `controlsList="nodownload"`, `:focus-within` controls visibility, `playbackRate` (`writing-mode: sideways-lr`), and `type="button"` + `aria-label`s.
  3. Upgrade `TextToSpeech` (`aria-labelledby` / `aria-label`, `type="button"`, BCP 47 `language` + `voices`/`rate`/`pitch`, `Intl.Segmenter` sentence chunking, progressive `CSS.highlights` word highlighting), `Picture` (`decoding="async"`, `img.decode()`, `fetchPriority`, `sizes="auto"`), and `Notification` (`'Notification' in window` iOS guard, `NotificationOptions.tag`, `navigator.permissions.query({name: 'notifications'})`).

---

## 5. Verification Gate (Per Phase)

Every phase must pass Koval UI's full verification pipeline before completion (with **zero git write operations**):
1. `CI=true pnpm lint:types`
2. `CI=true pnpm lint:code`
3. `CI=true pnpm lint:style`
4. `CI=true pnpm fix:mdx`
5. `pnpm test` & `pnpm test:storybook` (updating unit and Storybook interaction tests for upgraded native DOM semantics)
6. `CI=true pnpm build` & `CI=true pnpm build:docs`
7. Live visual & DOM/Top-Layer inspection across `themePodil`, `themeDnipro`, and `themeDovzhenko` in local Google Chrome via Chrome MCP.
