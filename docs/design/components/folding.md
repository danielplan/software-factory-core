# Folding

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how is something put away until it is wanted?

**Use it for:** Something most people don't need now, one press away.

**Instead:** themes of equal weight, [tabs](tabs.md); a few words about a
control, a [tooltip](tooltip.md).

## Examples

```tsx example: A quiet line that opens
<Collapsible className="grid justify-items-start gap-1.5 text-[13px]">
  <CollapsibleTrigger asChild>
    <Button variant="ghost" size="sm">
      <ChevronDown />
      Read more
    </Button>
  </CollapsibleTrigger>
  <CollapsibleContent>
    The list keeps its filter after a reload.
  </CollapsibleContent>
</Collapsible>
```

## Good and not

```tsx good: Says what is inside
<Button variant="ghost" size="sm">
  <ChevronDown />4 steps
</Button>
```

```tsx not: More of what?
<Button variant="ghost" size="sm">
  <ChevronDown />
  More
</Button>
```

## Sizes and kinds

One kind (`Collapsible`): a small quiet button with a chevron, and what it
opens under it.

## Rules

- Closed at first. It opens where it is, in 200 ms.
- A folded part is out of the keyboard's reach.

**See:** `packages/dashboard/src/components/ui/collapsible.tsx`,
`packages/dashboard/src/components/ai-elements/task.tsx`
