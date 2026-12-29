# Empty

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what shows when there is nothing yet?

**Use it for:** A page or list has nothing in it.

It holds for **every page and every list** in Kobble, new ones too.

There are three kinds:

1. **Never had anything:** the empty page.
2. **Nothing right now, but there was:** one quiet line.
3. **A small empty list** inside a page.

## Examples

```tsx example: The empty page: picture, what you get, one dark button, quietly the way past it
<div className="w-full max-w-[360px] text-left">
  <PageHead title="Signals" />
  <EmptyPage
    picture={<HeardExample />}
    title="Hear what people need"
    text="Everything people say about your app comes together here. Sieve makes tickets of it when you ask."
    action={
      <Button>
        <Plus />
        Add interviews or notes
      </Button>
    }
    quiet={
      <Button variant="ghost" className="text-muted-foreground">
        <Send />
        Send Mimic in
      </Button>
    }
  />
</div>
```

```tsx example: The page has the field that begins: no dark button, the way past it under the text
<div className="w-full max-w-[360px] text-left">
  <PageHead title="Planning" />
  <EmptyPage
    picture={<KoboldHead size={52} hat="beret" color="#e9a23b" />}
    title="See your idea before it is built"
    text="An exploration is a board you work on with Doodle. The idea you agree on goes to the factory."
    quiet={
      <Button variant="ghost" className="text-muted-foreground">
        <Radar />
        Explore a signal
      </Button>
    }
  />
</div>
```

```tsx example: Nothing right now, but there was: one quiet line
<p className="text-[13px] font-semibold text-muted-foreground">
  8 handed off, 1 dropped
</p>
```

```tsx example: A small empty list: what will be here and how to get it
<div className="grid w-full max-w-[280px] gap-2.5 text-center text-[13px]">
  <p className="font-medium">Nobody else is here yet</p>
  <div className="flex gap-2">
    <Input aria-label="Email" placeholder="name@company.com" />
    <Button>
      <Mail />
      Send invite
    </Button>
  </div>
</div>
```

## Good and not

```tsx good: Says what a person gets, one button begins
<div className="w-full max-w-[320px]">
  <EmptyPage
    picture={<KoboldHead size={52} hat="courier" color="#7a4fd0" />}
    title="Bring your app to people"
    text="Parcel packs what is ready into a version, and you decide when it goes out."
    action={<Button>Start</Button>}
  />
</div>
```

```tsx not: Says what is missing, and two buttons compete
<div className="grid w-full max-w-[320px] justify-items-center gap-2 rounded-xl bg-card p-6 text-center text-[13px] shadow-card">
  <p className="font-medium">No versions found</p>
  <div className="flex gap-2">
    <Button>Start</Button>
    <Button>Go to the first version</Button>
  </div>
</div>
```

```tsx good: All quiet: one line, no button
<p className="text-[13px] text-muted-foreground">All quiet</p>
```

```tsx not: No data, with a button nobody needs
<div className="grid justify-items-center gap-2 text-[13px]">
  No data
  <Button variant="ring">Refresh</Button>
</div>
```

## Rules

### Never had anything: the empty page

Use the shared `EmptyPage`. In the middle of one calm card under the page's
title, in this order:

1. A small picture made of the kobolds' and people's faces.
2. A short title that says what a person gets, not what is missing.
3. One or two sentences.
4. One dark button that begins.
5. Quietly under it (ghost buttons), the way past it, when there is one.

- When the page itself has the field that begins, that field is the one thing
  that begins: the empty page has no dark button, only the quiet way past it.
- **Nothing starts before the press:** no app, no AI, no looking around.
- Only for a page that never had anything: nothing open, and nothing finished,
  handled or dropped either. It goes away with the first thing on the page and
  doesn't come back by itself. The server says whether anything ever came in,
  handled things included.
- The page's head holds no second button that does what the card's does.

Examples to look at: Signals, Testing, Shipping and Planning.

### Nothing right now, but there was

- One quiet line, with no explanation and no button. Planning says how many
  were handed off or dropped, and Signals says "All quiet".
- All done is good news, not something missing.

### A small empty list inside a page

- Say what will be here and how to get it, with one button that goes there, or the field itself.
- Empty because all is done is one line, no button.

### Every kind

- A calm picture may help, such as the faces. Nothing childish.
- Still loading is not empty, and failed to load is not empty: show the
  problem, keep what was there.

**See:** `packages/dashboard/src/components/empty-page.tsx`,
`packages/dashboard/src/extensions/signals/nothing-yet.tsx`,
`packages/dashboard/src/extensions/explorations/nothing-yet.tsx`
