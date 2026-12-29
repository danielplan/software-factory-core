# Field

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does a person type something in?

**Use it for:** Text, a number, an address: one line, or a few.

**Instead:** for one of a few answers, [choice](choice.md); for on or off, [switch](switch.md); for a number picked from a range, a [slider](slider.md).

## Examples

```tsx example: A label above, the value suggested
<div className="w-full max-w-[240px] text-left">
  <Field label="Version" id="version">
    <Input id="version" defaultValue="1.4.3" />
  </Field>
</div>
```

```tsx example: A field with its button, both normal
<form className="flex w-full max-w-[280px] gap-2">
  <Input aria-label="New name" defaultValue="Order list" />
  <Button variant="ring">
    <Check />
    Rename
  </Button>
</form>
```

```tsx example: Long text grows with what is written
<div className="w-full max-w-[280px] text-left">
  <Field label="What to change" id="long">
    <Textarea id="long" defaultValue="The order list keeps its filter." />
  </Field>
</div>
```

## Good and not

```tsx good: A value suggested, with its reason
<div className="grid w-full max-w-[260px] justify-items-start gap-2 text-left text-[13px]">
  <p>
    <b>1.4.3</b>, because only fixes were merged.
  </p>
  <Button variant="ring">
    <Pencil />
    Change
  </Button>
</div>
```

```tsx not: An empty field: Version number
<Input
  aria-label="Version number"
  placeholder="Version number"
  className="max-w-[240px]"
/>
```

```tsx good: One height in the row
<div className="flex gap-2">
  <Input aria-label="Version" defaultValue="1.4.3" className="w-24" />
  <Button variant="ring">
    <Check />
    Use it
  </Button>
</div>
```

```tsx not: A small button beside a normal field
<div className="flex items-center gap-2">
  <Input aria-label="Version" defaultValue="1.4.3" className="w-24" />
  <Button variant="ring" size="sm">
    <Check />
    Use it
  </Button>
</div>
```

```tsx good: A mistake said under its field, in words that help
<div className="w-full max-w-[240px] text-left">
  <Field
    label="Version"
    id="mistake"
    problem="Use three numbers with dots, like 1.4.3."
  >
    <Input id="mistake" defaultValue="1.4" aria-invalid />
  </Field>
</div>
```

```tsx not: Invalid input
<div className="w-full max-w-[240px] text-left">
  <Field label="Version" id="invalid" problem="Invalid input">
    <Input id="invalid" defaultValue="1.4" aria-invalid />
  </Field>
</div>
```

## Sizes and kinds

- `Input` for one line, `Textarea` for a few, `Field` for the label, help and
  mistake around them, `FieldProblem` for the mistake in a form.
- Normal (32px) in a form or beside a button. `size="sm"` (28px) only in a row
  with small buttons.

## Rules

- Leave out what Kobble can find itself, or suggest a value with its reason.
- A label above it, and a help line under it only when needed.
- Things in one row share one middle line: use the shared row (`PromptInputRow`
  in a chat box), don't place them by hand. When the text has several lines,
  the buttons stay at the bottom.
- A mistake is said under its field, in words that help to fix it. What was typed stays.

**See:** `packages/dashboard/src/components/field.tsx`,
`packages/dashboard/src/components/ai-elements/prompt-input.tsx`,
`packages/dashboard/src/components/ui/input.tsx`,
`packages/dashboard/src/components/ui/textarea.tsx`,
`packages/dashboard/src/components/ui/label.tsx`,
`packages/dashboard/src/components/field-problem.tsx`,
`packages/dashboard/src/components/setting-input.tsx`
