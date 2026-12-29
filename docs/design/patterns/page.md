# Page

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how is a page put together?

**Use it for:** A place to go to, with an address to share.

## Examples

```tsx example: A title, a line about the page, its buttons at the right
<div className="w-full text-left">
  <PageHead
    title="Shipping"
    about="The next release, kept ready."
    actions={
      <Button>
        <Package />
        Release 1.4.3
      </Button>
    }
  />
</div>
```

```tsx example: On the shared frame
<div className="grid w-full max-w-[290px] grid-cols-[52px_1fr] overflow-hidden rounded-lg bg-ground text-left shadow-card">
  <div className="grid content-start gap-2 border-r border-border bg-card p-2">
    <Line className="w-full" />
    <Line className="w-full" />
    <Line className="w-full" />
  </div>
  <div className="grid content-start gap-2 p-3">
    <b className="text-[13px]">Shipping</b>
    <Line className="w-3/5 bg-card" />
    <div className="h-10 rounded-md bg-card shadow-card" />
  </div>
</div>
```

## Good and not

```tsx good: Auto-merge in the head of Review
<label className="flex w-full max-w-[260px] items-center justify-between gap-3 rounded-lg bg-card px-3 py-2 text-[13px] shadow-card">
  <b>Review</b>
  <span className="flex items-center gap-2">
    Auto-merge
    <Switch defaultChecked />
  </span>
</label>
```

```tsx not: Auto-merge in a settings menu for the page
<div className="grid w-full max-w-[290px] grid-cols-[52px_1fr] overflow-hidden rounded-lg bg-ground text-left shadow-card">
  <div className="grid content-start gap-2 border-r border-border bg-card p-2">
    <Line className="w-full" />
    <Line className="w-full" />
    <Line className="w-full" />
  </div>
  <div className="grid content-start gap-2 p-3">
    <span className="text-[13px] text-muted-foreground">Page settings</span>
    <Line className="w-3/5 bg-card" />
    <div className="h-10 rounded-md bg-card shadow-card" />
  </div>
</div>
```

## Rules

- The frame is shared: sidebar, then the page on the ground. On a phone the sidebar is a bar along the top.
- `PageHead` draws the title, one line about the page, and the buttons for the whole page at the right.
- A control sits where it acts. A setting for one column is in that column's head.
- Words in the head wrap on a phone. One line that cannot (long in Italian or German) widens the whole page and cuts off what is below; check `scrollWidth` there, not only the part you changed.
- Something made with one click has its button at the top right of its box, and the label says what comes out. With nothing to make, it is greyed out, with the reason beside it.

**See:** `packages/dashboard/src/components/layout/page-head.tsx`,
`packages/dashboard/src/extensions/factory/auto-merge.tsx`
