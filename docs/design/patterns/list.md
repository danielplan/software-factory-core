# List

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how do many things show together?

**Use it for:** Signals, releases, extensions, anything there are several of.

## Examples

```tsx example: Each thing its own row
<div className="grid w-full max-w-[300px] divide-y divide-border-soft overflow-hidden rounded-xl bg-card shadow-card">
  <div className="flex items-center gap-3 px-3 py-2">
    <TypeIcon type="bug" />
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-[13px] font-medium">
        The filter is gone after a reload
      </span>
      <span className="block truncate text-xs text-muted-foreground">
        3 people
      </span>
    </span>
  </div>
  <div className="flex items-center gap-3 px-3 py-2">
    <TypeIcon type="wish" />
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-[13px] font-medium">
        Print the orders of a day
      </span>
      <span className="block truncate text-xs text-muted-foreground">
        Asked twice
      </span>
    </span>
  </div>
</div>
```

## Good and not

```tsx good: 12 new signals, as one line
<div className="rounded-xl bg-card px-6 py-4 text-[13px] font-medium shadow-card">
  12 new signals
</div>
```

```tsx not: Twelve unsorted rows
<div className="grid w-full max-w-[300px] divide-y divide-border-soft overflow-hidden rounded-xl bg-card shadow-card">
  <div className="flex items-center gap-3 px-3 py-2">
    <TypeIcon type="bug" />
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-[13px] font-medium">Signal 1</span>
      <span className="block truncate text-xs text-muted-foreground">new</span>
    </span>
  </div>
  <div className="flex items-center gap-3 px-3 py-2">
    <TypeIcon type="wish" />
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-[13px] font-medium">Signal 2</span>
      <span className="block truncate text-xs text-muted-foreground">new</span>
    </span>
  </div>
  <div className="flex items-center gap-3 px-3 py-2">
    <TypeIcon type="bug" />
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-[13px] font-medium">Signal 3</span>
      <span className="block truncate text-xs text-muted-foreground">new</span>
    </span>
  </div>
  <div className="flex items-center gap-3 px-3 py-2">
    <TypeIcon type="wish" />
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-[13px] font-medium">Signal 4</span>
      <span className="block truncate text-xs text-muted-foreground">new</span>
    </span>
  </div>
</div>
```

## Rules

- Each thing is its own row: in one card with dividers, or its own
  [card](../components/card.md) with a gap between them. Groups fold, and an empty group is not shown.
- A group folds away and back in 200 ms (`grid-template-rows`), and a folded one is out of the keyboard's reach too (`inert`).
- Unsorted things are one pile with a count: a person only needs to know there are many.
- No counts anywhere else, such as in filter chips.
- An overview is read-only. A click opens the thing, in place or in a [side panel](../components/side-panel.md).

## A list whose order can be changed

- Say under its name what the order means ("Bolt starts at the top.").
- A card is dragged within the list, and a line shows where it will land. A button does the same for touch and keyboard ("Build next"), greyed out on the top card.
- It moves at once. When saving fails it goes back, and the list says why under its name.

**See:** `packages/dashboard/src/extensions/signals/sieve-things.tsx`, and for the order `packages/dashboard/src/extensions/factory/todo-cards.tsx`
