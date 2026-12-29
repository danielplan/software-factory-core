# Words

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does Kobble talk?

**Use it for:** Every word on a screen.

## Examples

```tsx example: The sizes, from a page title to a small note
<div className="grid w-full max-w-[260px] gap-2.5">
  <Size px={22} className="font-semibold">
    Page title
  </Size>
  <Size px={15} className="font-medium">
    A thing's title
  </Size>
  <Size px={13}>Everything else</Size>
  <Size px={12} className="text-muted-foreground">
    Small notes
  </Size>
</div>
```

## Good and not

```tsx good: Plain words
<p className="text-[13px]">
  Kobble reads what happens in your app every 30 minutes.
</p>
```

```tsx not: Words of the machine
<p className="text-[13px]">
  The export endpoint is polled at a 30 min interval.
</p>
```

```tsx good: A number says what it counts
<p className="text-[13px]">AI cost $2.10</p>
```

```tsx not: Nothing says of what
<p className="text-[13px]">$2.10</p>
```

```tsx good: A space and a lighter weight
<p className="text-[13px]">
  Backlog <span className="text-muted-foreground">#12</span>
</p>
```

```tsx not: A middle dot between words
<p className="text-[13px]">Backlog · #12</p>
```

## Rules

- Plain words a person who is not a developer would use.
- Say it once. Cut a line that repeats the title or what can be seen.
- A number says what it counts. An unusual one says compared to what ("7 times the usual").
- Long text wraps, it is never cut off.
- No middle dot between words: use a space and a lighter weight, or a sentence.
- An explanation sits inside its picture, not in a caption below.
- The same thing has the same name everywhere: Signals, Planning, Factory, Testing, Shipping; hand off, dismiss, explore. (An item in Planning is still an exploration.)
- Every word comes in three languages: [languages](../../built/languages.md).
