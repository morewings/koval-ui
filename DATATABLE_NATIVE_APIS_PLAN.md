# Koval UI — `DataTable` Native Modern Browser APIs Plan

> Extracted from [NATIVE_BROWSER_APIS_PLAN.md](./NATIVE_BROWSER_APIS_PLAN.md) as a dedicated execution plan for `src/lib/DataTable/`.
>
> **Architectural Decisions Locked In**
> 1. **Browser Target**: **Evergreen Latest** (latest Chromium, Safari, and Firefox).
> 2. **Theming & CSS Variables**: **`css-vars-hook` stays** — per-cell `useLocalTheme()` instances are hoisted to `DataTable`'s container `<LocalRoot>` rather than removed.
> 3. **DOM & API Evolution**: **Breaking DOM and prop improvements are accepted** (`<caption>`, `<colgroup>`, `<search>`, `<form>` wrappers).
> 4. **Token-Saving Model Routing**: Direct single-agent models only (**`Helium`**, **`Hydrogen`**, **`Neon (Medium)`**); skip `Orchestrator` and `Gemini Carbon`.

---

## 1. Current Baseline — What `DataTable` Already Gets Right
- Dynamic viewport sizing via `@supports (height: min(..., 100dvh))` in [DataTable.module.css](./src/lib/DataTable/DataTable.module.css#L9-L13).
- `@media (prefers-reduced-motion: reduce)` transition guard ([DataTable.module.css](./src/lib/DataTable/DataTable.module.css#L38-L40)).
- Native `ResizeObserver` + `useDeferredValue` ([DataTable.tsx](./src/lib/DataTable/DataTable.tsx#L211)), `window.matchMedia('(width >= 768px)')` ([Pagination.tsx](./src/lib/DataTable/Pagination.tsx#L62)), and `Intl` + `tabular-nums` cell formatters.
- Native `position: sticky` for `<thead>`, `<tfoot>`, pinned columns, and centered empty state ([DataTable.module.css](./src/lib/DataTable/DataTable.module.css#L67-L105)).
- Native `<dialog>` modals via `@/lib/Dialog` for `FilterDialog`, `EditDialog`, and `DeleteDialog`.

---

## 2. Approved Breaking DOM & Markup Upgrades

| Area | Current Markup / Mechanism | New Native Markup / Mechanism |
| :--- | :--- | :--- |
| **Table Caption** | External `<div id={captionId} className="table-caption">` + `aria-describedby` + magic `--caption-height: 60px` | Semantic `<caption>` (`caption-side: bottom`) directly inside `<table>` |
| **Column Sizing & Pinning** | 400+ per-cell `useLocalTheme()` hooks across `TableCell` & `CellWrapper` | Single table-level `<LocalRoot>` (`css-vars-hook`) + `<colgroup><col /></colgroup>` |
| **Filter Dialog** | Plain `<div>` layout (pressing `Enter` does not submit) | Semantic `<search>` landmark wrapping `<form onSubmit={...}>` |
| **Edit Dialog** | Plain `<div>` layout (pressing `Enter` does not submit) | Native `<form onSubmit={...}>` |
| **Table Pagination** | Duplicate hardcoded `id="input"` + JS `Enter` & `<= rowsCount` check | Unique `useId()` + `<form onSubmit={...}>` + native `min={1} max={rowsCount} required` & `:user-invalid` |

---

## 3. Summary Matrix: Task Groups & Recommended Models

Run each task group in a fresh conversation (or `/compact` between groups) referencing this document directly:

| Task Group | Scope | Complexity | Recommended Model | Backup / Escalation |
| :--- | :--- | :--- | :--- | :--- |
| **DT-1** | Hoist per-cell `useLocalTheme()` to container `<LocalRoot>` + `<colgroup>`, fix pinning math & `classname` typo, `ResizeObserverEntry`, CSS scroll-driven shadows, delete empty `Table.tsx` | Medium-High | **`Gemini Neon (Medium)`** | `Gemini Neon (High)` |
| **DT-2** | Semantic `<caption>`, `scope="col"`, `aria-sort`, `aria-selected` + `tr:has(input:checked)`, icon button `type="button"`/`aria-label`, `@container` breakpoints & CSS Logical Properties | Low-Medium | **`Gemini Helium (Medium)`** | `Gemini Hydrogen (Low)` |
| **DT-3** | `<search><form>` in `FilterDialog`, `<form>` + empty-columns crash fix in `EditDialog`, native `<form>` + `useId()` + Constraint Validation in `DataTable/Pagination` | Medium | **`Gemini Hydrogen (Medium)`** | `Gemini Neon (Low)` |
| **DT-4** | Locale-aware `Intl.Collator` text column sorting | Low | **`Gemini Helium (Low)`** | `Gemini Helium (Medium)` |
| **DT-Gate** | `DataTable` Vitest unit & Storybook tests, `lint:*`, `build`, and Chrome MCP theme verification | Low | **`Gemini Helium (Low)`** | `Gemini Hydrogen (Low)` |

---

## 4. Detailed Task Groups

### Task Group DT-1 — Container-Hoisted `css-vars-hook`, `<colgroup>`, Pinning Math & Scroll-Driven Shadows
- **Recommended Model**: **`Gemini Neon (Medium)`** *(Direct single-agent reasoning cleanly handles TanStack Table column offsets, `<colgroup>` width/pinning CSS variable schema, and scroll-timeline keyframes without Orchestrator handoff overhead.)*
- **Files**:
  - [src/lib/DataTable/DataTable.tsx](./src/lib/DataTable/DataTable.tsx)
  - [src/lib/DataTable/TableCell.tsx](./src/lib/DataTable/TableCell.tsx)
  - [src/lib/DataTable/cells/CellWrapper.tsx](./src/lib/DataTable/cells/CellWrapper.tsx)
  - [src/lib/DataTable/DataTable.module.css](./src/lib/DataTable/DataTable.module.css)
  - [src/internal/hooks/useResizeObserverNew.ts](./src/internal/hooks/useResizeObserverNew.ts)
  - [src/lib/DataTable/Table.tsx](./src/lib/DataTable/Table.tsx) *(delete)*
- **Deliverables**:
  1. **Hoist `useLocalTheme()` to Container Level**: Remove per-cell `useLocalTheme()` calls from [TableCell.tsx](./src/lib/DataTable/TableCell.tsx#L26-L40) and [CellWrapper.tsx](./src/lib/DataTable/cells/CellWrapper.tsx#L12-L20) (currently ~400+ hook instances per virtual scroll viewport). Bind per-column widths and pinning offsets once on `DataTable`'s container `<LocalRoot>` (`css-vars-hook`) paired with `<colgroup><col /></colgroup>`.
  2. **Fix `TableCell` & Column Pinning Bugs**:
     - Rename prop typo `classname` -> `className` in [TableCell.tsx](./src/lib/DataTable/TableCell.tsx#L17-L49).
     - Fix pinning offset bug at [DataTable.tsx](./src/lib/DataTable/DataTable.tsx#L366-L367) (and lines 415–419, 459–461) where `i === array.length` is always `false` in `.map()` and replace brittle `i + 1` pixel fudge offsets with accurate border/box-sizing offsets.
  3. **Zero-Reflow `ResizeObserverEntry`**: Update [useResizeObserverNew.ts](./src/internal/hooks/useResizeObserverNew.ts#L10-L15) to read `entries[0].borderBoxSize` / `entries[0].contentRect` instead of calling `ref.current.getBoundingClientRect()` (which forces a synchronous layout reflow inside the observer callback).
  4. **Pure-CSS Scroll Elevation Shadows**: Add **CSS Scroll-Driven Animations** (`animation-timeline: scroll(block)` and `animation-timeline: scroll(inline)`) in [DataTable.module.css](./src/lib/DataTable/DataTable.module.css#L67-L106) so sticky `<thead>`, `<tfoot>`, and left/right pinned columns display elevation shadows dynamically when content scrolls underneath—zero JS `scroll` listeners.
  5. **Remove Dead File**: Delete the empty 0-byte [src/lib/DataTable/Table.tsx](./src/lib/DataTable/Table.tsx).

---

### Task Group DT-2 — Semantic `<caption>`, Table ARIA, CSS `:has()`, `@container` & Logical Properties
- **Recommended Model**: **`Gemini Helium (Medium)`** *(Well-specified semantic HTML, ARIA attributes, and CSS upgrades with minimal reasoning overhead.)*
- **Files**:
  - [src/lib/DataTable/DataTable.tsx](./src/lib/DataTable/DataTable.tsx)
  - [src/lib/DataTable/DataTable.module.css](./src/lib/DataTable/DataTable.module.css)
  - [src/lib/DataTable/SelectableActions.tsx](./src/lib/DataTable/SelectableActions.tsx)
  - [src/lib/DataTable/cells/ColumnHeaderCell.tsx](./src/lib/DataTable/cells/ColumnHeaderCell.tsx)
  - [src/lib/DataTable/cells/ColumnFooterCell.tsx](./src/lib/DataTable/cells/ColumnFooterCell.tsx)
  - [src/lib/DataTable/cells/RowSelectionCell.tsx](./src/lib/DataTable/cells/RowSelectionCell.tsx)
  - [src/lib/DataTable/cells/Cells.module.css](./src/lib/DataTable/cells/Cells.module.css)
- **Deliverables**:
  1. **Native `<caption>`**: Replace `<div id={captionId} className={classes.tableCaption}>` ([DataTable.tsx](./src/lib/DataTable/DataTable.tsx#L549-L553)), `aria-describedby={caption && captionId}` (line 353), and hardcoded `--caption-height: 60px` ([DataTable.module.css](./src/lib/DataTable/DataTable.module.css#L25-L53)) with a native `<caption>` inside `<Table>` styled with `caption-side: bottom`.
  2. **Table Accessibility & `:has()` Row Highlighting**:
     - Set `scope="col"` and `aria-sort="ascending" | "descending" | "none"` on `<thead>` `<th>` cells ([DataTable.tsx](./src/lib/DataTable/DataTable.tsx#L369-L388)).
     - Set `aria-selected={row.getIsSelected()}` on body `<tr>`s and highlight selected rows purely in CSS via `tr:has(input[type="checkbox"]:checked)`.
     - Add `type="button"` and accessible `aria-label`s to icon-only `<button>`s in [ColumnHeaderCell.tsx](./src/lib/DataTable/cells/ColumnHeaderCell.tsx#L113-L115) (`IconEllipsisVertical`) and [ColumnFooterCell.tsx](./src/lib/DataTable/cells/ColumnFooterCell.tsx#L31-L50).
  3. **Container Queries (`@container`) & CSS Logical Properties**:
     - Set `container-type: inline-size` on `.height-container` and replace viewport `@media (--viewport-sm)` / `@media (--viewport-md)` rules in [DataTable.module.css](./src/lib/DataTable/DataTable.module.css#L115-L212) (`SelectableActions` and `Pagination` layout) with `@container` queries (and replace `useMatchMedia('(width >= 768px)')` in `Pagination.tsx` where CSS container layout suffices).
     - Migrate physical directional CSS (`left`, `right`, `margin-left`, `padding-right`, `justify-content: left / right`) to logical equivalents (`inset-inline-start/end`, `margin-inline-start`, `padding-inline-end`, `justify-content: start / end`).

---

### Task Group DT-3 — Native `<search>`, `<form>` Submission & Crash Fixes in Dialogs & Pagination
- **Recommended Model**: **`Gemini Hydrogen (Medium)`** *(Straightforward interactive dialog/form refactors + targeted Vitest tests.)*
- **Files**:
  - [src/lib/DataTable/dialogs/FilterDialog.tsx](./src/lib/DataTable/dialogs/FilterDialog.tsx)
  - [src/lib/DataTable/dialogs/EditDialog.tsx](./src/lib/DataTable/dialogs/EditDialog.tsx)
  - [src/lib/DataTable/dialogs/DeleteDialog.tsx](./src/lib/DataTable/dialogs/DeleteDialog.tsx)
  - [src/lib/DataTable/Pagination.tsx](./src/lib/DataTable/Pagination.tsx)
  - [src/lib/DataTable/DataTable.module.css](./src/lib/DataTable/DataTable.module.css)
- **Deliverables**:
  1. **`FilterDialog` `<search>` Landmark & `<form>`**: Wrap filter controls in the native HTML **`<search>`** element containing `<form onSubmit={...}>` so pressing `Enter` in any filter input applies the filter natively (and associates submit buttons cleanly).
  2. **`EditDialog` `<form>` & Runtime Crash Fix**:
     - Fix unconditional mount crash at [EditDialog.tsx](./src/lib/DataTable/dialogs/EditDialog.tsx#L64) where `useState(columnsConfig[0].id)` throws `TypeError: Cannot read properties of undefined (reading 'id')` whenever `columns={[]}` or no column has `editable: true`.
     - Wrap editable field inputs in `<form onSubmit={...}>` so pressing `Enter` submits edits natively.
  3. **`DataTable/Pagination` Native `<form>` & Constraint Validation**:
     - Replace hardcoded duplicate `id="input"` ([Pagination.tsx](./src/lib/DataTable/Pagination.tsx#L77-L84)) with `useInternalId()` so multiple `DataTable` instances on one page never collide.
     - Wrap `.paginationFieldset` in `<form onSubmit={...}>`, set `min={1} max={rowsCount} required` on `<input type="number">`, replace buggy JS `checkValidity = nextValue => nextValue <= rowsCount` (which accepts `0` and negative values!) and manual `onKeyUp` `Enter` logic with native `input.valueAsNumber` + `input.checkValidity()` + CSS `:user-invalid` / `:out-of-range`, and add `type="button"` / `type="submit"` + `aria-label` on the `IconEnter` button ([Pagination.tsx](./src/lib/DataTable/Pagination.tsx#L93-L98)).

---

### Task Group DT-4 — Locale-Aware `Intl.Collator` Sorting
- **Recommended Model**: **`Gemini Helium (Low)`** *(Small, self-contained sorting utility upgrade + unit tests.)*
- **Files**:
  - [src/lib/DataTable/tableFeatures/useTableColumns.tsx](./src/lib/DataTable/tableFeatures/useTableColumns.tsx)
  - [src/lib/DataTable/DataTable.tsx](./src/lib/DataTable/DataTable.tsx)
- **Deliverables**:
  1. Replace basic lexicographical text sorting (`SortingModes.text` in [useTableColumns.tsx](./src/lib/DataTable/tableFeatures/useTableColumns.tsx#L39-L47)) with a memoized **`new Intl.Collator(locale, {numeric: true, sensitivity: 'base'}).compare`** using `DataTable`'s resolved `locale` (natural numeric + diacritic/locale-aware sorting).

---

### Cross-Plan Synergies (Automatically Inherited from [NATIVE_BROWSER_APIS_PLAN.md](./NATIVE_BROWSER_APIS_PLAN.md))
`DataTable` automatically benefits when these main-plan task groups land (no duplicate work required here):
- **Task Group 1A & 1B**: Column header `Menu` (`popover="auto"` + CSS Anchor Positioning) and `FilterDialog` / `EditDialog` / `DeleteDialog` (`<dialog closedby>` + `@starting-style`) composite cleanly in the Top Layer without `<Portal>` clipping.
- **Task Group 4A**: `ViewDateCell`, `ViewCurrencyCell`, `ViewDecimalCell`, `ViewPercentageCell`, and `ViewUnitCell` inherit `<time>`, `<data>`, the `value={0}` fix, and ISO 4217 currency decimal defaults automatically from `DateTime` and `Number*`.

---

## 5. Verification Gate (`DT-Gate`)
- **Recommended Model**: **`Gemini Helium (Low)`**
- Run with **zero git write operations**:
  1. Targeted tests during iteration: `pnpm vitest run --config=vitest.config.ts src/lib/DataTable`
  2. Full static checks: `CI=true pnpm lint:types`, `CI=true pnpm lint:code`, `CI=true pnpm lint:style`, `CI=true pnpm fix:mdx`
  3. Full test & build verification: `pnpm test`, `pnpm test:storybook`, `CI=true pnpm build`, `CI=true pnpm build:docs`
  4. Visual & DOM inspection of `DataTable` stories (virtual, paginated, pinned columns, filters, edit modal, empty state) across `themePodil`, `themeDnipro`, and `themeDovzhenko` in local Google Chrome via Chrome MCP.
