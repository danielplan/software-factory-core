# Card

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what does a card in a list or on a board show?

**Use it for:** One thing among others: a signal, a piece of work, a persona.

**Instead:** for a row in one list, a [list](../patterns/list.md) with dividers; for settings, a [settings card](settings-card.md).

## Examples

```tsx example: A card of the Factory board
<BoardCard title="The order list forgets its filter" />
```

```tsx example: The frame, with a head and a button
<Card className="w-full max-w-[290px] gap-3 py-4 text-left">
  <CardHeader className="px-4">
    <CardTitle className="text-[15px]">Release 1.4.3</CardTitle>
    <CardAction>
      <Button variant="ring" size="sm">
        <Pencil />
        Change
      </Button>
    </CardAction>
  </CardHeader>
  <CardContent className="px-4 text-[13px]">Two fixes are ready.</CardContent>
</Card>
```

## Good and not

```tsx good: A red bug icon, its name on hover
<div className="grid w-full max-w-[250px] gap-1 rounded-lg border border-border bg-card px-3 py-2.5 text-left">
  <span className="flex items-center gap-2 text-[13px] font-medium">
    <TypeIcon type="bug" />
    The filter is gone
  </span>
  <span className="text-xs text-muted-foreground">3 people</span>
</div>
```

```tsx not: The word Bug on every card
<div className="grid w-full max-w-[250px] gap-1 rounded-lg border border-border bg-card px-3 py-2.5 text-left">
  <span className="flex items-center gap-2 text-[13px] font-medium">
    <TypeIcon type="bug" />
    The filter is gone (Bug)
  </span>
  <span className="text-xs text-muted-foreground">Bug, 3 people</span>
</div>
```

```tsx good: Title and one short line
<div className="grid w-full max-w-[250px] gap-1 rounded-lg border border-border bg-card px-3 py-2.5 text-left">
  <span className="flex items-center gap-2 text-[13px] font-medium">
    <TypeIcon type="bug" />
    Print the orders of a day
  </span>
  <span className="text-xs text-muted-foreground">Asked twice</span>
</div>
```

```tsx not: Title, reason, source, date and three labels
<div className="grid w-full max-w-[250px] gap-1 rounded-lg border border-border bg-card px-3 py-2.5 text-left">
  <span className="flex items-center gap-2 text-[13px] font-medium">
    <TypeIcon type="bug" />
    Print the orders of a day
  </span>
  <span className="text-xs text-muted-foreground">
    Asked twice, from an interview, on 3 May, because of the till. Labels:
    print, orders, till
  </span>
</div>
```

## Sizes and kinds

- A board card or a list's card: the thing itself.
- The frame (`Card`, `CardHeader`, `CardTitle`, `CardContent`): a box with a
  head, around anything else. Its buttons are small.

## Rules

- Only what helps to choose it: its type as an icon, its title, at most one short line. The full story is there when it is opened.
- The type is an icon, its name in a tooltip. Icons side by side share one style.
- Show the thing itself where there is a picture of it.
- A special state gets a [status sign](status-sign.md); a normal one gets nothing.

**See:** `packages/dashboard/src/extensions/factory/board-card.tsx`,
`packages/dashboard/src/extensions/signals/thing-row.tsx`, the frame `packages/dashboard/src/components/ui/card.tsx`
