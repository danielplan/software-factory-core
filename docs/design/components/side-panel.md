# Side panel

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does one item open beside its list?

**Use it for:** Reading or answering one item while its list stays in view.

**Instead:** for one short thing and back, a [dialog](dialog.md); for a place of its own, a [page](../patterns/page.md).

## Examples

```tsx example: The card beside its board
<div className="flex h-28 w-full max-w-[290px] overflow-hidden rounded-lg bg-ground shadow-card">
  <div className="grid flex-1 content-start gap-1.5 p-2.5">
    <Line className="w-4/5 bg-card" />
    <Line className="w-3/5 bg-blue/40" />
    <Line className="w-4/5 bg-card" />
  </div>
  <div className="grid w-[56%] content-start gap-2 border-l border-border bg-card p-3">
    <p className="text-xs font-medium">#12 The order list</p>
    <Line className="w-full" />
    <Line className="w-2/3" />
  </div>
</div>
```

## Good and not

```tsx good: A card opens beside the board
<div className="flex h-28 w-full max-w-[290px] overflow-hidden rounded-lg bg-ground shadow-card">
  <div className="grid flex-1 content-start gap-1.5 p-2.5">
    <Line className="w-4/5 bg-card" />
    <Line className="w-3/5 bg-blue/40" />
    <Line className="w-4/5 bg-card" />
  </div>
  <div className="grid w-[56%] content-start gap-2 border-l border-border bg-card p-3">
    <p className="text-xs font-medium">#12 The order list</p>
    <Line className="w-full" />
    <Line className="w-2/3" />
  </div>
</div>
```

```tsx not: A popup that hides the board
<div className="grid h-28 w-full max-w-[290px] place-items-center rounded-lg bg-foreground/40">
  <div className="h-20 w-4/5 rounded-lg bg-card p-3 text-xs font-medium shadow-lg">
    #12 The order list
  </div>
</div>
```

## Sizes and kinds

One width, beside the list. On a phone it covers the page. Its buttons are
small.

## Rules

- At most one small heading per part, and few text styles.
- A card's history gives each of the factory's notes one line; only a note
  whose text is the point, such as why the copy did not start, shows it in
  full under its line.
- When it gets crowded, a few [tabs](tabs.md) along its top.
- Live things only while they are live: a tab or link about running work goes when the work ends.

**See:** `packages/dashboard/src/extensions/factory/card-panel.tsx`
