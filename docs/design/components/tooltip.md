# Tooltip

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does a person learn what a sign means?

**Use it for:** The name of an icon, or a few words about what is pointed at.

**Instead:** what a person must know to go on, written on the page; more than a
line, [folding](folding.md).

## Examples

```tsx example: Point at the icon
<TooltipProvider>
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ring" size="icon" aria-label="Hand off">
        <Send />
      </Button>
    </TooltipTrigger>
    <TooltipContent>Hand off</TooltipContent>
  </Tooltip>
</TooltipProvider>
```

## Good and not

```tsx good: The name of the icon
<span className="rounded-md bg-foreground px-3 py-1.5 text-xs text-background">
  Hand off
</span>
```

```tsx not: A paragraph to read on hover
<span className="max-w-[240px] rounded-md bg-foreground px-3 py-1.5 text-xs text-background">
  This hands the card off to Bolt, who builds it, runs all tests and asks you
  when something is not clear.
</span>
```

## Sizes and kinds

One kind (`Tooltip`): dark, a few words.

## Rules

- Never the only place something is said: a phone has no hover.
- An icon button also has its name for a screen reader (`aria-label`).

**See:** `packages/dashboard/src/components/ui/tooltip.tsx`
