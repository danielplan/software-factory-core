# Button

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: which button do I take, and what is on it?

**Use it for:** Any press that does something.

**Instead:** to pick one of a few, [choice](choice.md); to turn something on or off, [switch](switch.md); to go to another part of the page, [tabs](tabs.md).

## How it works

```tsx live:
<HowAPressWorks
  press="Hand off"
  marks={[
    "An icon|the same for the same action everywhere",
    "One to three words|that say what it does",
    "One dark one|per page, dialog or box",
  ]}
  steps={[
    "You press|Its words say what will happen.",
    "It works on it|It spins, and can't be pressed twice.",
    "You see it happened|On the page, or in a toast with a link.",
  ]}
  done="#12 is in To do"
  open="Open"
/>
```

A button has an icon, one to three words and, at most once per page, dialog or
box, a dark fill. A press answers at once: while it works it spins and takes no
second press, and then you see that it happened, on the page or in a toast with
a link.

A button with a kobold on it is grey, or transparent beside a stronger one,
with the kobold's face in front of the words. Never blue or dark, also in a
dialog.

## Examples

```tsx example: Dark, for the main action
<Button>
  <Package />
  Release 1.4.3
</Button>
```

```tsx example: White, for every other action
<Button variant="ring">
  <Pencil />
  Change
</Button>
```

```tsx example: Quiet, beside a stronger one
<Button variant="ghost">
  <X />
  Close
</Button>
```

```tsx example: Blue, only to add or start something on a page of lists
<Button variant="blue">
  <Plus />
  Add interviews or notes
</Button>
```

```tsx example: Grey, the first action on a row
<Button variant="grey" size="sm">
  <Send />
  Hand off
</Button>
```

## Two sizes

```tsx example: Normal, 32px: a page's head, a form, a dialog, a field with its button
<div className="flex gap-2">
  <Input aria-label="Email" placeholder="name@company.com" />
  <Button>
    <Mail />
    Send invite
  </Button>
</div>
```

```tsx example: Small, 28px: a row of a list, a card, a panel
<div className="flex items-center gap-2 text-[13px]">
  <span>Print the orders</span>
  <Button variant="grey" size="sm">
    <Send />
    Hand off
  </Button>
  <Button variant="ring" size="sm">
    <FlaskConical />
    Explore
  </Button>
  <Button variant="ghost" size="icon-sm" aria-label="Dismiss">
    <X />
  </Button>
</div>
```

## One row, one height

```tsx good: Everything in the row is small
<div className="flex items-center gap-2">
  <Button variant="ring" size="sm">
    <Copy />
    Copy page
  </Button>
  <Button variant="ring" size="icon-sm" aria-label="Next page">
    <ArrowRight />
  </Button>
</div>
```

```tsx not: A small button beside a normal one
<div className="flex items-center gap-2">
  <Button variant="ring" size="sm">
    <Copy />
    Copy page
  </Button>
  <Button variant="ring" size="icon" aria-label="Next page">
    <ArrowRight />
  </Button>
</div>
```

## States

```tsx example: While it runs
<Button variant="ring" busy>
  Handing off
</Button>
```

```tsx example: Can't be pressed
<Button variant="ring" disabled>
  <Send />
  Hand off
</Button>
```

```tsx example: Its icon alone, only when it is obvious
<Button variant="ring" size="icon" aria-label="Hand off">
  <Send />
</Button>
```

## Good and not

```tsx good: One dark button in the box
<Button variant="ghost">Later</Button>
<Button><Package />Release 1.4.3</Button>
```

```tsx not: Three dark buttons side by side
<Button>Later</Button>
<Button>Notes</Button>
<Button>Release</Button>
```

```tsx good: Says what is added
<Button variant="blue">
  <Plus />
  Add interviews or notes
</Button>
```

```tsx not: Add what?
<Button variant="blue">+ Add</Button>
```

```tsx good: Short, with the number
<Button variant="ring">
  <Send />
  Hand off 2
</Button>
```

```tsx not: Says it twice
<Button variant="ring">
  <Send />
  Hand off all 2 ready
</Button>
```

```tsx good: A kobold on it: grey, with transparent beside it
<Button variant="grey" size="sm">
  <KoboldHead size={18} />
  Let Bolt build it
</Button>
<Button variant="ghost" size="sm">
  <KoboldHead size={18} />
  Explore with Doodle
</Button>
```

```tsx not: The same button in blue
<Button variant="blue" size="sm">
  <KoboldHead size={18} />
  Let Bolt build it
</Button>
```

```tsx good: Names what goes
<Button>
  <Trash2 />
  Delete #12
</Button>
```

```tsx not: Yes to what?
<Button>Yes</Button>
```

```tsx not: A red button
<Button className="bg-destructive hover:bg-destructive">
  <Trash2 />
  Delete #12
</Button>
```

## Sizes and kinds

| Size      | High | Where                                           |
| --------- | ---- | ----------------------------------------------- |
| (none)    | 32px | a page's head, a form, a dialog, beside a field |
| `sm`      | 28px | a row of a list, a card, a panel                |
| `icon`    | 32px | only an icon, beside normal ones                |
| `icon-sm` | 28px | only an icon, beside small ones                 |

| Kind (`variant`) | Looks             | For                                            |
| ---------------- | ----------------- | ---------------------------------------------- |
| (none)           | dark              | the one main action                            |
| `ring`           | white with a ring | every other action                             |
| `ghost`          | quiet, no frame   | beside a stronger one                          |
| `grey`           | soft grey         | the first of the [row actions](row-actions.md) |
| `blue`           | blue              | adds or starts something on a page of lists    |

There are no other sizes or kinds: anything else is a type error.

## Rules

- **Everything in one row has one height:** buttons, icon buttons, fields and
  selects. A row is all normal or all small, never both.
- A form, and a field with its button, is normal wherever it is, also inside a
  card or panel. Small is for the rows of a list and a card's own actions.
  A row that turns into a form (a name changed in place) is a form: its
  field and all its buttons are normal.
- A button's height, corners and text size come from its size, never from its
  `className`: a lint rule refuses it.
- One shape: all buttons have the same corners. Only the send arrow and the
  microphone of a chat are round (`round`).
- On a finger screen every button takes a press on at least 40px, also when it
  looks smaller: `Button` does this itself.
- At most one dark button in a page, dialog or box. A list whose every row has
  an action has white ones.
- Blue only for the one button that adds or starts something on a page of lists.
  Never green.
- No red button. A delete is the dark button with a bin, and its words name what
  goes.
- An icon before the words, the same for the same action everywhere: Play
  starts, Square stops, RotateCw restarts, Send hands off, Trash2 deletes, Plug
  connects, Download installs, Check saves.
- Only Cancel and the buttons of a simple yes or no dialog have none. A link
  button (`asChild`) puts its icon inside the link.
- An icon alone only when it is obvious. Otherwise add its words.
- One to three words that say what it does.
- On a row: [row actions](row-actions.md). While it runs:
  [waiting](../patterns/waiting.md).

**See:** `packages/dashboard/src/components/ui/button.tsx`
