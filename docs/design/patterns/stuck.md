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

## Your turn: nothing happens until a person acts

- One red bar above the board, **Your turn**, only while a card waits: a
  question, a stop, a merge that did not get through, or a card Mimic wants
  looked at. Never a second box for one of these.
- A tile says how the card stands in one bold line, then its number, title and
  how long it has waited. A tap opens its window.
- Acted on in one place: on the board such a card keeps its title and a red
  **Your turn**, without lines or buttons. A click on it opens the same window.
- All its windows have one frame (`turn-window.tsx`): the card, the headline,
  what is said, and one row of buttons of one height. The quiet ones are on
  the left, what moves the card is on the right, and one is dark.

### A question

The question, why in a sentence or two, the rest behind **Read more**, the
ready answers (the suggested one first; a tap sends it), a line for your own
words with **Send answer**, **Ask Sprocket** and **Close card**.

### A report

- For a finished card. It asks nothing, so it offers no answers to pick: an AI
  is not waiting for one. It shows what happened, and the buttons move the card.
- What the person gets, then what did not go through with what that means for
  them, what nobody tried, and what works. No steps and no program's words:
  those are behind **Details**.
- What Mimic suggests, with its face. It never suggests to merge what only the
  person can try before they tried it.
- **Details**, **Close card**, **Send back** (opens a field, with a draft when
  something failed) and **Merge**.

## A stop that asks nothing

Its window, or its box in the card's panel, says:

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

- Paused did not fail: calm grey, on the card in Building, one line on why and
  whether it goes on by itself, then **Resume** and **Back to To do**. It is
  not in the bar.
- A failed try that is tried again is a pause, not a stop.
- Always the real reason, and what happens next.
- A question to a person is shown whole, never cut to a line.

**See:** `packages/dashboard/src/extensions/factory/turn-bar.tsx`,
`turn-report.tsx`, `stuck-popup.tsx`, `paused-card.tsx`, `halt-box.tsx`
