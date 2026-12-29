# Colours

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what does each colour mean?

**Use it for:** Always: colour carries meaning and is otherwise absent.

## Examples

```tsx example: What each colour means
<Swatch colour="--primary" name="Dark" means="The main action" />
<Swatch colour="--blue" name="Blue" means="Adds or starts; the builder at work" />
<Swatch colour="--type-bug" name="Red" means="A bug, or something failed" />
<Swatch colour="--warning" name="Amber" means="Waits for a person" />
<Swatch colour="--success" name="Green" means="It worked, or is ready" />
<Swatch colour="--merged" name="Purple" means="Merged" />
```

```tsx example: Text, from the strongest
<div className="grid w-full max-w-[260px] gap-2">
  <Strength colour="--foreground">Strongest</Strength>
  <Strength colour="--foreground-2">Strong</Strength>
  <Strength colour="--muted-foreground">Quiet</Strength>
  <Strength colour="--label">Label</Strength>
  <Strength colour="--faint">Faintest</Strength>
</div>
```

## Good and not

```tsx good: A paused card in grey
<StatusSign kind="paused" tint="grey" words="Paused" />
```

```tsx not: A paused card in red
<StatusSign kind="paused" tint="red" words="Paused" />
```

## Rules

- **Dark** (`--primary`): the main action.
- **Blue** (`--blue`): the one button that adds or starts something on a page of lists; the builder at work.
- **Red** (`--type-bug`, `--destructive`): a bug, or something that really failed.
- **Amber** (`--warning`): it waits for a person.
- **Green** (`--success`): it worked, or it is ready.
- **Purple** (`--merged`): merged.
- **Doodle's orange with a hand-drawn line and Doodle's face:** Doodle's [notes on a sketch](../../features/planning/sketch-notes.md), never part of the screen drawn. Never a plain orange box for them: that reads as amber, waiting for a person.
- Use the variables, never a value of your own. A company's theme may change them.
- Text, from the strongest: `--foreground`, `--foreground-2`, `--muted-foreground`, `--label`, `--faint`. Text is readable on what it sits on (WCAG AA, 4.5:1), except `--label` and `--faint`, which are only for short labels beside stronger text.
- The page is light only: a company theme's rules for a computer set to dark are switched off (`packages/dashboard/src/lib/light-only.ts`).

**See:** `packages/dashboard/src/index.css`
