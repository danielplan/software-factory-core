# Together

[Knowledge base](../index.md) · [UI docs](index.md)

**Type:** Reference · Answers: how do the parts go together?

The combinations the app uses. Copy the closest one (**Code** under it). In
each, one row has one height: normal (32px) in heads, forms, dialogs and
beside a field; small (28px) in rows, cards and panels. A form keeps the
normal height wherever it is, also inside a card or a panel
([button](components/button.md)).

## A field with its button

```tsx example: Both normal
<form className="flex w-full max-w-[320px] gap-2">
  <Input aria-label="New name" defaultValue="Order list" />
  <Button variant="ring">
    <Check />
    Rename
  </Button>
</form>
```

## A row with its actions

```tsx example: All small
<div className="flex w-full max-w-[340px] items-center gap-2 rounded-xl bg-card px-3 py-2.5 shadow-card">
  <span className="min-w-0 flex-1 truncate text-left text-[13px] font-medium">
    Print the orders
  </span>
  <Button variant="grey" size="sm">
    <Send />
    Hand off
  </Button>
  <Button variant="ghost" size="icon-sm" aria-label="Dismiss">
    <X />
  </Button>
</div>
```

## A settings card

```tsx example: A field, then Save
<Topic title="Live app" about="Where Kobble reads what people say.">
  <Field label="Address" id="together-address">
    <Input id="together-address" defaultValue="https://shop.example.com" />
  </Field>
  <Button variant="ring" className="justify-self-start">
    <Check />
    Save
  </Button>
</Topic>
```

## A card with a head and a button

```tsx example: The button small, at the right
<Card className="w-full max-w-[320px] gap-3 py-4 text-left">
  <CardHeader className="px-4">
    <CardTitle className="text-[15px]">Release 1.4.3</CardTitle>
    <CardDescription>Two fixes are ready.</CardDescription>
    <CardAction>
      <Button size="sm">
        <Package />
        Release
      </Button>
    </CardAction>
  </CardHeader>
</Card>
```

## A dialog with a form

```tsx example: Cancel and one dark button, normal size
<div className="grid w-full max-w-[320px] gap-3 rounded-lg border bg-background p-4 text-left shadow-lg">
  <p className="text-[15px] leading-tight font-semibold">Rename #12</p>
  <Field label="Title" id="together-title">
    <Input id="together-title" defaultValue="Order list" />
  </Field>
  <div className="flex justify-end gap-2">
    <Button variant="ring">Cancel</Button>
    <Button>
      <Check />
      Rename
    </Button>
  </div>
</div>
```

## A question with a suggested answer

```tsx example: A tap sends it
<div className="grid w-full max-w-[320px] gap-2 text-left text-[13px]">
  Which address should the mail come from?
  <Choices
    choices={[
      { label: "hello@company.com", recommended: true },
      { label: "orders@company.com" },
    ]}
    onAnswer={() => undefined}
  />
</div>
```
