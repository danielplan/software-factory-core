# Movement

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what may move, and how?

**Use it for:** Something changed, or a kobold is working.

## Examples

```tsx example: A spinner while the product works
<LoaderCircle className="size-5 animate-spin text-muted-foreground" />
```

```tsx live: Rows come in one after another, 40 ms apart
<ComingIn
  rows={["A row comes in", "The next one follows", "Then it stands still"]}
  again="Play it again"
/>
```

## Good and not

```tsx good: The row moves while Sieve sorts
<div className="animate-pulse rounded-xl bg-card px-6 py-4 text-[13px] shadow-card">
  Sieve is sorting
</div>
```

```tsx not: A pulsing dot
<span className="size-2.5 animate-ping rounded-full bg-success" />
```

## Rules

- 150 to 250 ms, easing out. It never makes anyone wait. Nothing bounces or loops without a reason.
- One movement is longer: a hand-off on its way to the builder flies a sheet, 2.4 s again and again, to show the wait. Nobody waits for it, and it stops when the hand-off does ([quiet hand-off](../../features/planning/quiet-hand-off.md)).
- What a kobold works on moves while it works.
- Longer work of the product itself moves too, and says how far it is ([waiting](../patterns/waiting.md)).
- The sidebar is calm: who is at work shows, and nothing there moves all the time. It is on every page, so it must not pull the eye.
- On a board card, only work this computer is doing right now moves; work on another computer, or waiting, stands still ([building status](../../features/factory/cards/building-status.md)).
- What may move: something opening or closing, something coming in (changes fading in one after another, 40 ms apart, the first eight), a spinner while the product works, a soft light on something that happens by itself.
- A row coming in fades and rises a little; a row that goes slides away and fades, starting at the press, and comes back if it did not go.
- Use `motion.css`, do not write your own. Nothing moves under `prefers-reduced-motion`, so everything must read well standing still.

**See:** `packages/dashboard/src/motion.css`
