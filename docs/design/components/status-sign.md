# Status sign

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: when does a thing show its state, and how?

**Use it for:** A thing is in a special state a person should notice.

**Instead:** for a normal state, nothing; for something that went wrong, a [problem box](problem-box.md).

## Examples

```tsx example: The special cases, each with an icon and a few words
<StatusSign kind="building" tint="blue" words="Fix the checks" more="4 min" />
<StatusSign kind="asks" tint="amber" words="Asks you" />
<StatusSign kind="paused" tint="grey" words="Paused" />
<StatusSign kind="clash" tint="red" words="Clash" />
```

## Good and not

```tsx good: A chip with a hammer: Fix the checks 4 min
<StatusSign kind="building" tint="blue" words="Fix the checks" more="4 min" />
```

```tsx not: A blinking dot
<span className="size-2.5 animate-pulse rounded-full bg-blue" />
```

```tsx good: In the column Building, nothing extra
<BoardCard title="Print the orders of a day" type="feature" />
```

```tsx not: A chip Building in the column Building
<StatusSign kind="building" tint="blue" words="Building" />
```

## Sizes and kinds

One size. The colour says the kind: blue at work, amber asks you, grey paused,
red a clash.

## Rules

- Only for a special case. Never repeat what the column or place already says.
- A small chip with an icon and a few words that say what is happening.
- No pulsing dots, and no dot in place of words. The one still dot is on a working kobold in the sidebar and on a live tab.
- The colour follows [the colours](../foundations/colours.md).

**See:** `packages/dashboard/src/extensions/factory/status-sign.tsx`
