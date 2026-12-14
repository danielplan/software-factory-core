# Prototypes in a device frame, with sizes to switch (card #484)

## Request

[Card #484](https://github.com/danielplan/software-factory-core/issues/484):
Bigger shows a prototype the way it looks on a real device, never zoomed in
(the 125% `PAGE_ZOOM` goes), in a device frame, with a size switch in the
panel's header: Phone 390, Tablet 768, Laptop 1280, Desktop 1440. Web
products get all four and start on Laptop; phone products start on Phone and
get Tablet too. The small card on the board and "Show on your phone" stay.

## First look

The problem is there: `prototype-screen.tsx` had `PAGE_ZOOM = 1.25` and
`pageZoom()`.

## Decisions (the card left them to the builder)

- Switcher: a group of segments (`Segment` of `prototype-switches.tsx`) in the
  panel's header beside the close button, each with a device's icon and its
  width; below the `md` width only the icons show. Name and width are in the
  button's title; the name is also for screen readers.
- The size is not remembered per exploration: it lives while the panel is
  open (state of `BiggerPanel`), and starts on the product's first size each
  time. Cheap to add later.
- Frame by product, not by size: a web product's page is always in a plain
  browser window (a thin top bar of three dots), also at Phone, whose window
  is then 390 wide and as tall as the panel; a phone product is always in the
  dark device frame (390 × 844 at Phone, 768 × 1024 at Tablet).
- The page is as tall as the panel shows at its scale, so the window fills the
  panel; a device keeps its own height and is shrunk as a whole to fit.
- `useStageHeight` and the phone's `AROUND` guess are gone: the panel's room
  is measured with a `ResizeObserver` on the box the device sits in.

## Plan and checks

1. `bigger-sizes.ts` (sizes, never above 100%, fit): unit test
   `packages/dashboard/test/bigger-sizes.test.ts`. Done.
2. `prototype-bigger.tsx`: panel, switch, browser window, device frame;
   `PrototypePanel` takes `tools`. Done.
3. Words in en/it/de (`explore.sizes`). Done.
4. Docs: a new page `docs/reference/features/prototype-bigger.md` (the Bigger text moved out of `prototypes.md`, which was over its size limit and may not grow), listed in the features index. Done.

Looked at in the browser (a harness page rendering the real `BiggerPanel`
over a small responsive page; the harness was removed):
laptop, phone, desktop of a web product; phone and tablet of a phone product.

![Laptop](factory/runs/issue-484-laptop.png)
![Phone](factory/runs/issue-484-phone.png)
![Desktop](factory/runs/issue-484-desktop.png)
![Phone product at Phone](factory/runs/issue-484-phone-app.png)
![Phone product at Tablet](factory/runs/issue-484-phone-app-tablet.png)

## Not checked

A real exploration with a live prototype (the harness stood in for it); the
small card and "Show on your phone" were not touched by the change.

## Company changes

None: no extension point, file or command changed, so no migration.

## Refactor review

Reviewed the diff of the card (`bigger-sizes.ts`, `prototype-bigger.tsx`,
`prototype-screen.tsx`, `prototype-stage.tsx`) against its callers
(`LiveScreen` is the only user of `BiggerPanel`; `PrototypePanel`'s other
callers do not pass `tools`). Responsibilities are split cleanly (pure fit
maths in a tested module, layout in the component); no library fits what the
code does (a `ResizeObserver` and a few styles), and no new package was added.
One small change: the `Room` type was declared in both files and a component
shared its name; it is now one exported type and the component is `Measured`.
Checks after it: type check, lint, `knip`, the sizes' tests. No behaviour
changed.

## Later

- The size could be remembered per exploration if the team asks for it.
- The tablet in a phone's frame reuses the phone's dark frame class; a
  tablet-shaped frame (smaller corner radius) would look more exact.
