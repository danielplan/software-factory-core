# Choice

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does a person pick one of several?

**Use it for:** One of a few options, or an answer to a question.

**Instead:** for on or off, [switch](switch.md); for actions rather than answers, [buttons](button.md).

## Examples

```tsx example: The suggested one is framed and says so
<div
  className="grid w-full max-w-[270px] gap-2.5"
  role="radiogroup"
  aria-label="Where it runs"
>
  <ChoiceCard
    chosen={false}
    suggested
    icon={<Laptop />}
    title="This computer"
    text="Starts right away"
    onChoose={() => undefined}
  />
  <ChoiceCard
    chosen={false}
    icon={<Globe />}
    title="A server"
    text="Runs day and night"
    onChoose={() => undefined}
  />
</div>
```

```tsx example: Another one picked: only the badge stays
<div className="grid w-full max-w-[270px] gap-2.5">
  <ChoiceCard
    chosen={false}
    suggested
    settled
    icon={<Laptop />}
    title="This computer"
    text="Starts right away"
    onChoose={() => undefined}
  />
  <ChoiceCard
    chosen
    icon={<Globe />}
    title="A server"
    text="Runs day and night"
    onChoose={() => undefined}
  />
</div>
```

## Good and not

```tsx good: The badge beside its name
<div className="grid w-full max-w-[270px] gap-2.5">
  <ChoiceCard
    chosen={false}
    suggested
    icon={<Laptop />}
    title="This computer"
    text="Starts right away"
    onChoose={() => undefined}
  />
</div>
```

```tsx not: All alike, though the AI picked one
<div className="grid w-full max-w-[270px] gap-2.5">
  <ChoiceCard
    chosen={false}
    icon={<Laptop />}
    title="This computer"
    text="On this machine"
    onChoose={() => undefined}
  />
  <ChoiceCard
    chosen={false}
    icon={<Globe />}
    title="A server"
    text="Runs day and night"
    onChoose={() => undefined}
  />
</div>
```

```tsx good: The picked answer spins, the others dim
<Button variant="ring" busy>
  This computer
</Button>
<Button variant="ring" disabled>
  A server
</Button>
```

```tsx not: The answer lands in the reply box and waits for Send
<Input defaultValue="This computer" aria-label="Reply" className="max-w-[180px]" />
<Button><Send />Send</Button>
```

## Sizes and kinds

- `ChoiceCard` for a few big choices, each with an icon.
- `Choices` for a question's answers, one button each: in a chat, and in a
  dialog that asks one thing. It draws its own buttons: you give it no size
  or kind.
- Many options: a combobox, with the same two heights as a field.

## Rules

- A name, and one line where the name alone doesn't say it.
- A picked answer is sent at once.
- The suggested answer looks the same everywhere: a thin blue frame, a very
  light blue ground and the badge **Suggested** beside its name (`Suggested`
  in `components/suggested.tsx`), in words, never a star, a sparkle or a
  gradient alone. Once another one is picked, only the badge stays.
- Suggested is never the same as picked: picked keeps its dark frame and tick,
  and one answer can be both. Nothing is picked or sent by itself because it is
  suggested.
- A kobold's question in a chat: each answer is a button of its own, its
  number always showing, and the last one is a field for **Your own idea…**, an
  answer like the others. Answered, the question stays readable with only the
  pick and their own words, green with a tick, and **Change** after a tap.
- What waits for an answer on a board has a blue ring and says
  **Waiting for you**, then **Answered**.
- An answer that is tried out first (a slider, an order) has one line saying
  what will be sent next to **Send**, from the start; then **✓ Sent**, and
  **Send again** once changed.
- Many options: a combobox (`packages/dashboard/src/components/ui/combobox.tsx`).

**See:** `packages/dashboard/src/components/choice-card.tsx`; the suggested
answer `packages/dashboard/src/components/suggested.tsx`; in a chat
`packages/dashboard/src/extensions/explorations/ask-widget.tsx`; tried out
first `packages/dashboard/src/extensions/explorations/board/sketch-send.tsx`
