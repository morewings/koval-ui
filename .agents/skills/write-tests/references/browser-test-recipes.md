# Koval UI Browser Test Recipes

## 1. Standard Library API Contract (`libraryAPITestCase`)

Every public component accepting `DataAttributes & LibraryProps` should include `libraryAPITestCase`:

```tsx
import {describe} from 'vitest';

import {libraryAPITestCase} from '@/internal/LibraryAPI/libraryAPITestCase.tsx';

import {MyComponent} from './MyComponent.tsx';

describe('MyComponent', () => {
    libraryAPITestCase(MyComponent, 'MyComponent', {
        defaultProps: {children: 'Demo'},
    });
});
```

- If a component unmounts its DOM node until opened via context (e.g., `Dialog`, `Drawer`), pass a custom `wrapper` that opens the component in `useEffect` (see `src/lib/Dialog/Dialog.test.tsx`). Because `page.render` wraps everything in `<Provider>` automatically, custom wrappers render inside `<Provider>` and do not need to import `<Provider>`.
- If a component intentionally does not forward a DOM `ref`, pass `{skipRef: true}`.

## 2. Shared `<Provider>` Setup & Store-Driven Hooks (`Dialog`, `Drawer`, `Toast`, `Notification`)

`vitest.config.ts` registers `src/internal/testUtils/setupVitest.tsx`, so `page.render(...)` and `page.renderHook(...)` from `vitest/browser` automatically load `@/lib/CSS/styles.css` and wrap the tree in `<Provider>` (mounting `<DialogProvider>`, `<NotificationProvider>`, `<ToastProvider>`, and `<DrawerProvider>`).

- Standard test (no `<Provider>` import needed):
  ```tsx
  const TriggerHarness: FC = () => {
      const {openDialog} = useDialogState('confirm-id');
      return (
          <>
              <Button onClick={() => openDialog()}>Open</Button>
              <Dialog id="confirm-id" dialogTitle="Confirm">
                  Body
              </Dialog>
          </>
      );
  };

  await page.render(<TriggerHarness />);
  ```
- Custom theme or opting out of `<Provider>`:
  ```tsx
  import {render} from '@/internal/testUtils';
  import {themeDnipro} from '@/lib/Theme';

  await render(<Button>Themed</Button>, {theme: themeDnipro});
  await render(<Provider>...</Provider>, {withoutProvider: true});
  ```

## 3. Portals & Top-Layer `<dialog>` Queries

Overlays rendered through `@/internal/Portal` (`Tooltip`, `Menu`, `Toast`, `Notification`, `Drawer`) or native `<dialog>` (`Dialog`) may live outside the scoped `container` returned by `render()`. Query them at the document level using `page` from `vitest/browser`:

```tsx
import {page, userEvent} from 'vitest/browser';

await expect.element(page.getByRole('button', {name: 'Close'})).toBeVisible();
await userEvent.keyboard('{Escape}');
```

## 4. Form Controls & Sync / Async / External Validation

Koval inputs integrate with the native HTML Constraint Validation API (`HTMLInputElement.checkValidity()`, `validationMessage`, `setCustomValidity()`):

- **Sync validator**: Pass a regular arrow function `(value, validity, formState) => string`. Return `''` when valid or a non-empty error string when invalid.
- **Async validator (`AsyncFunction` requirement + 1000ms debounce)**:
  - `src/internal/inputs/useValidation.ts` detects async mode via `validation?.constructor.name === 'AsyncFunction'` and wraps it in `AwesomeDebouncePromise(validatorFn, 1000)`.
  - **Pitfall**: Wrapping an async function directly in `vi.fn(async () => ...)` creates a synchronous `Mock` wrapper (`constructor.name !== 'AsyncFunction'`), causing `useValidation` to run in sync mode! Instead, pass a real `async` arrow function and call your `vi.fn()` spy inside it, then poll with `{timeout: 2500}`:
    ```tsx
    const spy = vi.fn();
    const asyncValidator = async (value: unknown) => {
        spy(value);
        return String(value) === 'bad' ? 'Invalid value' : '';
    };
    ```
- **External validation**: Pass `validation={ValidationState.error}` (or `valid`, `inProgress`, `pristine`) along with `errorMessage="..."`.
- **`<Form>` submission**: `<Form onSubmit={(event, formState) => ...}>` prevents default submission automatically and passes serialized `Record<string, FormDataEntryValue>` as the second argument.

## 5. Responsive Viewports & Hooks

To test `useBreakpoint`, `useMatchMedia`, `useResizeObserverNew`, or responsive CSS in `Layout`/`Navigation`/`Pagination`:

```tsx
import {page} from 'vitest/browser';

await page.viewport(320, 568); // Matches Koval viewportXS
const {result} = await page.renderHook(() => useMyHook());
```

## 6. Storybook `play` Interaction Tests (`storybook/test`)

When adding an interactive test directly inside `<Component>.stories.tsx`, import utilities from `storybook/test` (never `@storybook/test` and never `vitest` inside stories):

```tsx
import {expect, fn, userEvent, within} from 'storybook/test';

export const InteractiveDemo: Story = {
    args: {
        onClick: fn(),
    },
    play: async ({canvasElement, args}) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button'));
        await expect(args.onClick).toHaveBeenCalledTimes(1);
    },
};
```
