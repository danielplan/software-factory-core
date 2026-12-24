# What the owner needs to try it

Read this with [answer](answer.md) when you finish. On a card in Review the
owner presses **Try it**: the factory starts the card's own branch in a copy of
its own, with the demo's data, the stand-ins and the real AI (the way your own
copy was started), and opens a page in a new tab, with the card's number on
it. You tell it where to open and what situation to make, with your finish's
`try_it`:

```json
{
  "open": "/explore",
  "set_up": "an exploration with the idea \"Add a dark mode\"."
}
```

- **`open`**: the path of the page in the product that has a page (it starts
  with `/`; never an address of another site). Leave it out for the page's
  start.
- **`set_up`**: the situation to make there, in the words the product's own
  `tryIt` says in your prompt. The product makes it with its own command in
  the copy before the page opens. Leave it out when the page's start is all
  the owner needs. Say nothing the product's words do not name: the copy makes
  nothing else.

The **steps** the owner sees on the card are your promises that are
`not-proven`: each one's `look_at` (what it is), `try_it` (what to do) and
`should_see` (what they should see when it works). Write them short and for
the owner, who is not a developer: one thing to do, one thing to see. The
owner marks each **Works** or **Doesn't work**; one that does not goes back to
the builder with its words.

Only what needs the owner (their taste, their phone, their account) belongs
there. What your copy can try itself, with the real AI and the stand-ins your
prompt names, you try yourself: it is never left to the owner.
