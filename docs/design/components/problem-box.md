# Problem box

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what does a person see when something went wrong?

**Use it for:** An action failed, or something can't be read.

**Instead:** for work that is stuck or waits, [stuck, paused, failed](../patterns/stuck.md); for a mistake in a field, the line under it ([field](field.md)).

## Examples

```tsx example: A problem
<ProblemBox
  title="1.4.2 was not taken back"
  text="GitHub did not answer, so it is still released. Wait a moment, then try again."
/>
```

```tsx example: A warning: it works, but perhaps not as meant
<ProblemBox
  warning
  title="A setting Kobble does not know"
  text="`colour` in factory.json is left alone."
/>
```

## Good and not

```tsx good: What happened, why, how things stand, what to do
<ProblemBox
  title="1.4.2 was not taken back"
  text="GitHub did not answer, so it is still released. Wait a moment, then try again."
/>
```

```tsx not: That did not work
<ProblemBox title="That did not work" text="Something went wrong." />
```

## Sizes and kinds

Red for a problem, amber (`warning`) for something that may not work as meant.

## Rules

- What happened, the real reason, how things stand now, what to do next.
- On the thing itself, not at the top of the page.
- The way out is right there: try again, answer, or open the setting.
- One thing failing doesn't hide the rest.
- A problem is a soft red box. A warning (something that works, but perhaps not as meant, such as a setting Kobble does not know) is a soft amber one with a triangle: `ProblemBox` with `warning`.

**See:** `packages/dashboard/src/components/layout/problem-box.tsx`
