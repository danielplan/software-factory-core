# Stuck, paused, failed

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what shows when work stopped?

**Use it for:** Work that doesn't go on by itself.

## Examples

```tsx example: Stuck: a question, answered where it shows
<div className="grid w-full max-w-[300px] gap-2 text-left">
  <ProblemBox
    warning
    title="Bolt has a question about #12"
    text="Should the filter stay after signing out?"
  />
  <Button size="sm" variant="ring" className="justify-self-end">
    <MessageCircle />
    Answer
  </Button>
</div>
```

## Good and not

```tsx good: Grey: Paused, and what it waits for
<div className="grid justify-items-center gap-1.5 text-[13px]">
  <StatusSign kind="paused" tint="grey" words="Paused" />
  The disk is full. Carries on by itself.
</div>
```

```tsx not: Red, Could not finish, for a pause
<StatusSign kind="stuck" tint="red" words="Could not finish" />
```

```tsx good: The question, with answers to tap
<div className="grid w-full max-w-[280px] gap-2 text-left text-[13px]">
  Which address should the mail come from?
  <Button variant="ring">hello@company.com</Button>
  <Button variant="ring">orders@company.com</Button>
</div>
```

```tsx not: Needs attention
<p className="text-[13px] font-medium">Needs attention</p>
```

## Stuck: a person is needed

- One amber bar above the board, **Stuck**, only while a card waits, with how
  many wait for you. Tiles side by side on a wide screen, stacked on a phone.
- A tile says its kind, how long it has waited and the title. Nothing else.
- Five kinds, each an icon and a colour: Your decision (blue), Needs something
  (amber), Could not finish (red), Out of sessions (grey), Kobble's to fix
  (violet).

- A tap opens a small popup: kind and number, the question, why in a sentence
  or two, the rest behind **Read more**, the ready answers (the suggested one
  first, softly blue and marked; a tap sends it), one line for your own words
  with **Send answer**, **Ask Sprocket** and **Close card**.
- An answered card leaves the bar at once and says "Your answer is with Bolt:
  …" on the board.
- Acted on in one place: while a card's question is open, the card has no
  **Merge** or **Resolve** of its own, on the board or opened. It keeps its red
  border and **Clash** sign.

## A stop that asks nothing

- One sentence: what did not happen and why ("Not merged yet: a download
  didn't come through.").
- Under it, in grey, whether anything is wrong with the card.
- The button that helps (**Merge again**, **Resolve again**, **Try again**) and
  **Show details**, which opens the program's own words in a fixed-width box
  that keeps its lines.
- No answer box: that is only for a real question.
- Said once: a card with this message has no box or button of its own for the
  same job, such as **Clashes with main**. The message adds that line.

## Paused and failed

- Paused did not fail: calm grey, on the card in Building, one line on what it
  waits for. It is not in the bar.
- A failed try that is tried again is a pause, not a stop.
- Always the real reason, and what happens next.
- A question to a person is shown whole, never cut to a line.

**See:** `packages/dashboard/src/extensions/factory/stuck-bar.tsx`,
`stuck-popup.tsx`, `halt-box.tsx`
