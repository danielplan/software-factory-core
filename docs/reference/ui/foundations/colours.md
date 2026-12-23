# Colours

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what does each colour mean?

**Use it for:** Always: colour carries meaning and is otherwise absent.

| Good                  | Not                  |
| --------------------- | -------------------- |
| a paused card in grey | a paused card in red |

- **Dark** (`--primary`): the main action.
- **Blue** (`--blue`): the one button that adds or starts something on a page of lists; the builder at work.
- **Red** (`--type-bug`, `--destructive`): a bug, or something that really failed.
- **Amber** (`--warning`): it waits for a person.
- **Green** (`--success`): it worked, or it is ready.
- **Purple** (`--merged`): merged.
- **Doodle's orange with a hand-drawn line and Doodle's face:** Doodle's [notes on a sketch](../../features/sketch-notes.md), never part of the screen drawn. Never a plain orange box for them: that reads as amber, waiting for a person.
- Use the variables, never a value of your own. A company's theme may change them.
- Text, from the strongest: `--foreground`, `--foreground-2`, `--muted-foreground`, `--label`, `--faint`. Text is readable on what it sits on (WCAG AA, 4.5:1), except `--label` and `--faint`, which are only for short labels beside stronger text.
- The page is light only: a company theme's rules for a computer set to dark are switched off (`packages/dashboard/src/lib/light-only.ts`).

**See:** `packages/dashboard/src/index.css`
