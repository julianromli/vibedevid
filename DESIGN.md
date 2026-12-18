# VibeDev ID design

Dark-first and monochrome: color on screen comes from community content (screenshots, covers, event images), not from the chrome. Tokens live in `app/globals.css`; the mechanical rules (no raw palette in chrome, full focus ring, no faded text, closed variant set, spacing scale) are tests in `tests/unit/repo-rules/design-tokens.spec.ts`. This file holds the calls a test cannot make.

## Color roles

- Surfaces rise in lightness: `background` (page), `card` (grouped containers, sidebar), `popover` (anything floating: menus, dialogs, tooltips). Hover and selected rows use `accent`.
- Two hues, one job each. `destructive`: delete or no-undo actions and errors. `brand`: promo or upgrade calls to action and the first chart series. No other hue in chrome.
- Status markers keep their own hue: green for success, active, approved, published, online; yellow or amber for pending, featured, needs-attention, near-limit; blue for the Moderator role; red for the Admin role. Errors still use `destructive`, never a palette red.
- Edges: `field` for text inputs, textareas and dropzones; `border` for dividers and card edges; `input` for outline-button edges.
- White labels on `brand` and `destructive` fall below AA contrast. Keep them to one short action.

## Buttons

```text
Most important action on the view?
 ├── Yes → default (one per view)
 └── No
      ├── Last step of a delete or no-undo action? → destructive
      ├── Starts a delete flow (opens the confirm)? → danger-subtle
      ├── Promo or upgrade call to action? → brand (one per page)
      ├── Goes to another page? → Link, or variant="link"
      ├── Toolbar, icon-only or Cancel? → ghost
      ├── Low-weight action in a group of three or more? → tertiary
      ├── Filter or toggle on a busy area? → outline
      └── Default → secondary
```

Do not pad a small button to enlarge its tap target; `buttonVariants` already extends it on touch. A button inside a field (clear, show password) adds `before:hidden`.

## Fields

- Every text field is `Input`, `InputWithIcon` or `Textarea`. Call sites pass layout and size only, never colors, borders or focus styles (`fieldClassName` owns them).
- Each field has a visible `Label` or an `aria-label`; the placeholder is an example, not the label. Icons drawn over a field take `pointer-events-none`.
- A textarea that is the only field of a posting form (the comment box) also submits on Cmd/Ctrl+Enter. In multi-field forms Enter only adds a line.

## Layout and shape

- Page content: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- Radius: `rounded-md` buttons, inputs, badges; `rounded-lg` large buttons and popovers; `rounded-xl` cards and dialogs. A child inside a padded parent takes a smaller radius than the parent.
- Tech-stack tags use the `secondary` badge. A `destructive` badge uses the danger-subtle look, not a solid fill.
