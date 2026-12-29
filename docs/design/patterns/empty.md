# Empty

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what shows when there is nothing yet?

**Use it for:** A page or list has nothing in it.

There are two: the **empty page** of a stage that never had anything
(Signals, Testing, Shipping), and the small empty list inside a page.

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

```tsx example: What will be here and how to get it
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

### The empty page

Use the shared `EmptyPage`. In the middle of one calm card under the page's
title, in this order:

1. A small picture made of the kobolds' and people's faces.
2. A short title that says what a person gets, not what is missing.
3. One or two sentences.
4. One dark button that begins.
5. Quietly under it (ghost buttons), the way past it, when there is one.

- **Nothing starts before the press:** no app, no AI, no looking around.
- Only for a page that never had anything. It goes away with the first thing
  on the page and doesn't come back by itself. The server says whether
  anything ever came in, handled things included.
- The page's head holds no second button that does what the card's does.

| Page              | Title                                    | Button                  | Under it                            |
| ----------------- | ---------------------------------------- | ----------------------- | ----------------------------------- |
| Signals           | Hear what people need                    | Add interviews or notes | Send Mimic in, Connect the live app |
| Testing (planned) | See your app through other people's eyes | Start                   | Plan a run right away               |
| Shipping          | Bring your app to people                 | Start                   | Go to the first version             |

### Every empty page or list

- Say what will be here and how to get it, with one button that goes there, or the field itself.
- Empty because all is done is good news: one line, no button.
- A calm picture may help, such as the faces. Nothing childish.
- Failed to load is not empty: show the problem, keep what was there.

**See:** `packages/dashboard/src/components/empty-page.tsx`,
`packages/dashboard/src/extensions/signals/nothing-yet.tsx`
