# Row actions

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what can a person do on a row without opening it?

**Use it for:** Actions that repeat on every row or card of a list.

**Instead:** for the one action of a page or dialog, a [button](button.md); for more than a few actions on one thing, open it in a [side panel](side-panel.md).

## Examples

```tsx example: The first action grey, the others outlined, an X to throw away
<div className="flex items-center gap-2">
  <Button variant="grey" size="sm">
    <ArrowRight />
    Send
  </Button>
  <Button variant="ring" size="sm">
    <FlaskConical />
    Explore
  </Button>
  <Button variant="ghost" size="icon-sm" aria-label="Dismiss">
    <X />
  </Button>
</div>
```

## Good and not

```tsx good: A white Update on each row, one Update all 3 above
<div className="grid gap-2">
  <Button size="sm">
    <Download />
    Update all 3
  </Button>
  <Button variant="ring" size="sm">
    <Download />
    Update
  </Button>
  <Button variant="ring" size="sm">
    <Download />
    Update
  </Button>
</div>
```

```tsx not: A dark Update on every row
<div className="grid gap-2">
  <Button size="sm">
    <Download />
    Update
  </Button>
  <Button size="sm">
    <Download />
    Update
  </Button>
  <Button size="sm">
    <Download />
    Update
  </Button>
</div>
```

```tsx good: Send all 3, once, at the top
<Button variant="grey" size="sm">
  <ArrowRight />
  Send all 3
</Button>
```

```tsx not: Send all in every group
<div className="grid gap-2">
  <Button variant="grey" size="sm">
    <ArrowRight />
    Send all
  </Button>
  <Button variant="grey" size="sm">
    <ArrowRight />
    Send all
  </Button>
</div>
```

## Sizes and kinds

All are small (`sm`, `icon-sm`), 28px, with the same corners as every
[button](button.md). `grey` for the first action, `ring` for the others, a
`ghost` X to throw away.

## Rules

- All the actions of a row have one height.
- Light: the first action grey, the others outlined, an X to throw away. Also when only one row has one.
- A setting's row with one button (**Change**, **Connect**) is not this: its
  button is `ring` ([settings card](settings-card.md)).
- Always visible, never only on hover. On a phone they shrink to their icons.
- On a ticket in Signals: a quiet button without a frame, a kobold's face
  and one word, right beside the X. A planned ticket has no X: one grey button,
  Bolt's face and **Let Bolt build it**.
- A button with a kobold's face is never outlined: grey for the first,
  `ghost` for the others ([button](button.md)).
- An action for all items is offered once for the whole page, and says how many.

**See:** `packages/dashboard/src/extensions/signals/ready-row.tsx`,
`packages/dashboard/src/extensions/signals/thing-row.tsx`
