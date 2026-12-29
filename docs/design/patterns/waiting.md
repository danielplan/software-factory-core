# Waiting

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what does a person see from the press until it is done?

**Use it for:** Anything that takes longer than a moment.

## Examples

```tsx example: The pressed thing shows a spinner
<Button busy>Sending</Button>
```

## Good and not

```tsx good: Update spins and takes no second press
<Button variant="ring" busy>
  Update
</Button>
```

```tsx not: Nothing changes until it is done
<Button variant="ring">
  <Download />
  Update
</Button>
```

## Rules

- At once: the pressed thing shows a spinner beside its icon. Others that would clash dim and lock.
- Done, and it shows here: the page changes, nothing else. Done elsewhere: a [toast](../components/toast.md).
- Failed: the thing comes back as it was, with a [problem box](../components/problem-box.md).
- No progress screen for something that just moves on. No spinner for opening, going to a page or copying.
- Longer work (a minute or more) moves, says what it does now and how far it is. Never a still line.
- How far is a count or an amount with a thin line that fills; when it cannot be known, a turning sign and the time so far. Never a made-up percentage.
- A slim row for it, as Sieve's and an interview's: `BusyRow` (`packages/dashboard/src/extensions/signals/busy-row.tsx`).
- In code, `Button` spins by itself when `onClick` returns the promise. A handler that drops it looks idle, and nothing fails. `busy` covers work known otherwise. Its failure is the caller's to show.

**See:** `packages/dashboard/src/extensions/factory/stuck-popup.tsx`
