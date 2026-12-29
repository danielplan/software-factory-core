# Face

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: when does a kobold or a persona show, and how?

**Use it for:** A kobold speaks or works, or a persona is meant.

**Instead:** for a thing and not someone, its type's icon.

## Examples

```tsx example: Each kobold wears the hat of its job
<Team />
```

```tsx example: Asleep when resting
<KoboldHead size={40} hat="beret" color="#e9a23b" asleep />
```

## Good and not

```tsx good: Bolt's face beside Building 2 cards
<span className="flex items-center gap-2 text-[13px]">
  <KoboldHead size={34} hat="trucker" color="#1f9a6e" />
  Building 2 cards
</span>
```

```tsx not: A robot icon, or a whole sentence
<span className="text-[13px]">
  Sieve is currently analysing your signals, please wait
</span>
```

## Sizes and kinds

From 18px on a button to 52px on an empty page; asleep when resting.

## Rules

- An agent at work is shown, not described: its face, what it is on, very little text.
- In lists and cards, draw only the face, never a body. No border or ring.
- A face stands free; where it can be pressed, hovering lifts it a little and a click opens the team's panel.
- Each kobold wears the hat of its job (`packages/dashboard/src/lib/kobolds.ts`). A resting one is asleep, eyes closed.
- A persona has a hat and a soft colour that never change. Someone no persona stands for is an empty grey tile.

**See:** `packages/dashboard/src/components/kobold-face.tsx`
