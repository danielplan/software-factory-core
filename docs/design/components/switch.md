# Switch

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how is something turned on or off?

**Use it for:** A setting that is on or off.

**Instead:** for one of several, [choice](choice.md); for something that needs a sign-in or a key first, a row with its button, as below.

## Examples

```tsx example: Works at once, with no Save
<label className="flex w-full max-w-[260px] items-center justify-between gap-4 text-left text-[13px]">
  <span>A card is ready</span>
  <Switch defaultChecked />
</label>
```

## Good and not

```tsx good: A name, and a switch
<label className="flex w-full max-w-[260px] items-center justify-between gap-4 text-left text-[13px]">
  <span>A card is ready</span>
  <Switch defaultChecked />
</label>
```

```tsx not: A second line that only repeats the name
<label className="flex w-full max-w-[260px] items-center justify-between gap-4 text-left text-[13px]">
  <span>
    A card is ready
    <span className="block text-xs text-muted-foreground">
      It is ready for your review
    </span>
  </span>
  <Switch defaultChecked />
</label>
```

```tsx good: Says why, with the way out right there
<div className="flex w-full items-center justify-between gap-4 text-left text-[13px]">
  <span>
    Slack
    <span className="block text-xs text-muted-foreground">Not connected</span>
  </span>
  <Button variant="ring" size="sm">
    <Plug />
    Connect
  </Button>
</div>
```

```tsx not: A grey switch and no word why
<label className="flex w-full max-w-[260px] items-center justify-between gap-4 text-left text-[13px]">
  <span>Slack</span>
  <Switch disabled />
</label>
```

## Sizes and kinds

One switch, on or off. In a row of settings its name is at the left and the
switch at the right.

## Rules

- Works at once, with no Save.
- A second line only when the name isn't enough.
- A setting that would always be on is left out.

**See:** `packages/dashboard/src/components/ui/switch.tsx`
