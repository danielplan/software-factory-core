# Toast

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does a person hear that something is done?

**Use it for:** It worked, and the result is somewhere else.

**Instead:** for something that went wrong on this thing, a [problem box](problem-box.md).

## Examples

```tsx example: Where it went, with a link
<div className="flex w-full max-w-[290px] items-center gap-3 rounded-lg border border-border bg-popover px-4 py-3 text-[13px] shadow-lg">
  <span className="font-medium">Card #12 is in To do.</span>
  <span className="ml-auto font-semibold text-blue">Open</span>
</div>
```

```tsx live: Press to see the real one
<ShowToast title="Card #12 is in To do.">Show it</ShowToast>
```

## Good and not

```tsx good: Says where it went, with a link
<div className="flex w-full max-w-[290px] items-center gap-3 rounded-lg border border-border bg-popover px-4 py-3 text-[13px] shadow-lg">
  <span className="font-medium">Card #12 is in To do.</span>
  <span className="ml-auto font-semibold text-blue">Open</span>
</div>
```

```tsx not: A progress screen until it is there
<div className="grid justify-items-center gap-2 text-[13px] text-muted-foreground">
  <LoaderCircle className="size-6 animate-spin" />
  Handing off, please wait
</div>
```

## Sizes and kinds

One kind, at the bottom of the window (`toast` from Sonner).

## Rules

- Says where it went, with a link.
- Not for a problem: that is a [problem box](problem-box.md). Not when the page itself shows the change.

**See:** `packages/dashboard/src/extensions/explorations/hand-off-toast.tsx`
