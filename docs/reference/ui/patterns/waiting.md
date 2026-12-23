# Waiting

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what does a person see from the press until it is done?

**Use it for:** Anything that takes longer than a moment.

| Good                                       | Not                              |
| ------------------------------------------ | -------------------------------- |
| **Update** spins and takes no second press | nothing changes until it is done |
| only the changed card is redrawn           | the whole board blinks           |
| **Handing off…**, then the row slides away | the row leaves, a gap waits      |

- At once: the pressed thing shows a spinner beside its icon. Others that would clash dim and lock.
- Done, and it shows here: the page changes, nothing else. Done elsewhere: a [toast](../components/toast.md).
- Failed: the thing comes back as it was, with a [problem box](../components/problem-box.md).
- No progress screen for something that just moves on. No spinner for opening, going to a page or copying.
- In code, `Button` spins by itself when `onClick` returns the promise. A handler that drops it looks idle, and nothing fails. `busy` covers work known otherwise. Its failure is the caller's to show.

**See:** `packages/dashboard/src/extensions/factory/stuck-picks.tsx`
