# Settings card

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: where does a setting go?

**Use it for:** Settings that belong together, on the Settings page.

**Instead:** one thing among many, a [card](card.md); one setting that is only
on or off, a [switch](switch.md) where it acts.

## Examples

```tsx example: A title, a line about it, the settings and Save
<Topic title="Live app" about="Where Kobble reads what people say.">
  <Field label="Address" id="address">
    <Input id="address" defaultValue="https://shop.example.com" />
  </Field>
  <Button variant="ring" className="justify-self-start">
    <Check />
    Save
  </Button>
</Topic>
```

## Good and not

```tsx good: A row per thing, its button at the right
<Topic title="Keys" about="What your products may use.">
  <div className="flex items-center justify-between gap-4 text-[13px]">
    <span>Mail</span>
    <Button variant="ring" size="sm">
      <Pencil />
      Change
    </Button>
  </div>
</Topic>
```

```tsx not: A dark button on every row
<Topic title="Keys" about="What your products may use.">
  <div className="flex items-center justify-between gap-4 text-[13px]">
    <span>Mail</span>
    <Button size="sm">
      <Pencil />
      Change
    </Button>
  </div>
  <div className="flex items-center justify-between gap-4 text-[13px]">
    <span>Payments</span>
    <Button size="sm">
      <Pencil />
      Change
    </Button>
  </div>
</Topic>
```

## Sizes and kinds

- `Topic`: a card with a title, a line about it, and anything in it.
- `GroupCard`: a group of the server's settings, with its fields and Save.
- A form's fields and its Save are normal size; a row's button is small.
- A service not connected yet is a row too: its name, **Not connected**
  quietly under it, and **Connect** at the right ([switch](switch.md)).

## Rules

- One card per theme, each with its own address.
- A second line only when the title isn't enough.

**See:** `packages/dashboard/src/components/settings-card.tsx`
