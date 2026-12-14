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

## Result (feature check)

**Built:** Bigger shows a prototype on a device's width, never zoomed in, with
a size switch (Phone 390, Tablet 768, Laptop 1280, Desktop 1440) in the
panel's header. A web product sits in a plain browser window and starts on
Laptop; a phone product sits in the dark device frame, starts on Phone and
offers Tablet. The 125% zoom is gone.

**How to try it:** open an exploration with a running prototype, press the
enlarge button on its screen (Bigger), and tap the sizes in the header. A web
prototype: the page re-lays out at each width (its own breakpoints apply); a
phone prototype: Phone, then Tablet.

**What the check could not do:** a real running prototype. This copy's demo
project (Acme) has only package lists and no app code, and Doodle needs an AI
key to work out how to start one (pressing Start showed "Doodle could not get
your app to start"), so there is no stand-in to click through. Instead the
real `BiggerPanel` of this branch (built from the branch's sources, served by
this copy's server) was opened in a throwaway page over a small responsive
page in a real iframe; the page was removed afterwards. Not tried: the
enlarge button on a live card (`LiveScreen`, whose open/close the change did
not touch; it now passes `kind` from the screen's frame), the small card on
the board, "Show on your phone". The owner should open Bigger once on a real
prototype in their own factory.

### Journeys

1. **A person wants to see a web prototype bigger.** Steps: open Bigger on a
   web product. Happened: it starts on Laptop (1280), in a browser window
   with a thin bar, shrunk to 68% to fit the panel, never above 100%; no
   console errors, no failed requests.
   ![Laptop](factory/runs/issue-484-check-laptop.png)
2. **A person wants to see it on a phone, a tablet and a big desktop.** Steps:
   tap 390, 768, 1440. Happened: at 390 one column, at 768 two columns, at
   1440 four columns shrunk to 61%; the selected size is marked, the window
   fills the panel's height.
   ![Phone](factory/runs/issue-484-check-phone.png)
   ![Tablet](factory/runs/issue-484-check-tablet.png)
   ![Desktop](factory/runs/issue-484-check-desktop.png)
3. **A person wants to see a phone app bigger.** Steps: open Bigger on a
   phone product, then tap 768. Happened: starts on Phone in the dark frame,
   only Phone and Tablet offered; Tablet shows the app at 768 in the frame,
   shrunk to fit.
   ![Phone app](factory/runs/issue-484-check-phone-app.png)
   ![Phone app, tablet](factory/runs/issue-484-check-phone-app-tablet.png)
4. **A person wants to use it in a narrow window, then close it.** Steps: a
   700 px wide window, open, press Escape. Happened: the sizes show as icons
   only (name and width in the tooltip), the title shortens, the page fits;
   Escape closed the panel; no console errors.
   ![Narrow](factory/runs/issue-484-check-narrow.png)

Also run: the sizes' unit tests (7 pass); the words exist in English,
Italian and German.

### Fixed while checking

Nothing needed.

### Later

- The size is not remembered per exploration (the builder's note); nobody
  asked for it.
- The tablet in a phone's frame reuses the phone's frame shape (the
  builder's note).

## Knowledge base

New page `docs/reference/features/prototype-bigger.md` (listed in the features
index; the Bigger text left `prototypes.md`, which may not grow). One lesson in
`docs/reference/lessons/trying-kobble-in-a-copy.md`: looking at a piece that
needs a running prototype through a throwaway harness page. The design system
needs no rule: the size switch is the board's existing segment control (a
grey track, the chosen one white). Nothing for the core's kits: the lesson
holds for any company, but only as a way of working (suggestion for the core:
none beyond the lesson).
