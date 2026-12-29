# Slider

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does a person pick a number from a range?

**Use it for:** An amount where roughly right is fine, and its meaning is shown
as it moves.

**Instead:** an exact number, a [field](field.md); one of a few, a
[choice](choice.md).

## Examples

```tsx example: The value, what it means, and the slider
<div className="grid w-full max-w-[260px] gap-2 text-left">
  <b className="text-[15px]">5 days</b>
  <Slider defaultValue={[5]} min={1} max={14} aria-label="Days" />
  <span className="text-xs text-muted-foreground">
    A week of orders in one list.
  </span>
</div>
```

## Good and not

```tsx good: Says the value and its unit
<div className="grid w-full max-w-[260px] gap-2 text-left">
  <b className="text-[15px]">5 days</b>
  <Slider defaultValue={[5]} min={1} max={14} aria-label="Days" />
</div>
```

```tsx not: A slider with no number
<div className="w-full max-w-[260px]">
  <Slider defaultValue={[5]} min={1} max={14} aria-label="Days" />
</div>
```

## Sizes and kinds

One kind (`Slider`), as wide as its place.

## Rules

- Say the value with its unit, and what it means.
- The suggested value has the badge **Suggested** ([choice](choice.md)).

**See:** `packages/dashboard/src/components/ui/slider.tsx`
