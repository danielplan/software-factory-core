# Chat window

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does a window to talk to a kobold behave?

**Use it for:** Talking to Sprocket or another kobold over the page.

## Examples

```tsx example: As tall as what was said
<div className="grid w-full max-w-[290px] gap-2 text-left">
  <Bubble align="end" variant="secondary" className="justify-self-end">
    <BubbleContent className="text-[13px]">What is Bolt doing?</BubbleContent>
  </Bubble>
  <div className="flex items-end gap-2">
    <KoboldHead size={26} />
    <Bubble variant="outline">
      <BubbleContent className="text-[13px]">
        It is running all tests on #12.
      </BubbleContent>
    </Bubble>
  </div>
</div>
```

## Good and not

```tsx good: As tall as its two messages
<div className="grid w-full max-w-[290px] gap-2 text-left">
  <Bubble align="end" variant="secondary" className="justify-self-end">
    <BubbleContent className="text-[13px]">What is Bolt doing?</BubbleContent>
  </Bubble>
  <div className="flex items-end gap-2">
    <KoboldHead size={26} />
    <Bubble variant="outline">
      <BubbleContent className="text-[13px]">Running the tests.</BubbleContent>
    </Bubble>
  </div>
</div>
```

```tsx not: Header Sprocket, then Hi, I am Sprocket
<div className="grid w-full max-w-[290px] gap-2 text-left">
  <Bubble align="end" variant="secondary" className="justify-self-end">
    <BubbleContent className="text-[13px]">Hello</BubbleContent>
  </Bubble>
  <div className="flex items-end gap-2">
    <KoboldHead size={26} />
    <Bubble variant="outline">
      <BubbleContent className="text-[13px]">
        Hi, I am Sprocket. I am here to help you with anything you like.
      </BubbleContent>
    </Bubble>
  </div>
</div>
```

## Rules

- As big as what is in it, growing as things are added.
- Opens and grows only when the person did something.
- Never wider than the screen. Something beside the talk (a plan) takes its
  place under 1024 px; what was typed stays, and the talk comes back where its
  answer shows.
- A press on the page closes it, but not right after a press in the window:
  the window may have shrunk under a double press.
- No header over the talk. A name stands over a message only when somebody
  else spoke before.
- Say a little, keep the rest one press away, never gone.
- Minimal, but clear what to do: give a few things to press.
- A talk that fails says why under the last message, and offers Try again,
  which asks the same without showing it twice.

**See:** `packages/dashboard/src/components/layout/sprocket-dock.tsx`,
`packages/dashboard/src/components/chat-stopped.tsx`
