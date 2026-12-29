# Dialog

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: when does something open on top of the page?

**Use it for:** One short thing, then back to the page. Or a yes before something hard to take back.

**Instead:** for reading one item while its list stays, a [side panel](side-panel.md); for the result of an action, a [toast](toast.md).

## Examples

```tsx example: As big as what is in it
<div className="grid w-full max-w-[290px] gap-3 rounded-lg border bg-background p-4 text-left shadow-lg">
  <p className="text-[15px] leading-tight font-semibold">Delete #12?</p>
  <p className="text-[13px] text-muted-foreground">Its branch goes too.</p>
  <div className="flex justify-end gap-2">
    <Button variant="ring">Cancel</Button>
    <Button>
      <Trash2 />
      Delete #12
    </Button>
  </div>
</div>
```

```tsx live: Press to see the real one
<OpenDialog title="Delete #12?" text="Its branch goes too." yes="Delete #12">
  Open it
</OpenDialog>
```

## Good and not

```tsx good: Names the thing and what will be gone
<div className="grid w-full max-w-[290px] gap-3 rounded-lg border bg-background p-4 text-left shadow-lg">
  <p className="text-[15px] leading-tight font-semibold">Delete #12?</p>
  <p className="text-[13px] text-muted-foreground">Its branch goes too.</p>
  <div className="flex justify-end gap-2">
    <Button variant="ring">Cancel</Button>
    <Button>
      <Trash2 />
      Delete #12
    </Button>
  </div>
</div>
```

```tsx not: Are you sure?
<div className="grid w-full max-w-[290px] gap-3 rounded-lg border bg-background p-4 text-left shadow-lg">
  <p className="text-[15px] leading-tight font-semibold">Are you sure?</p>
  <div className="flex justify-end gap-2">
    <Button variant="ring">No</Button>
    <Button>Yes</Button>
  </div>
</div>
```

## Sizes and kinds

As wide as what is in it. Its buttons are normal size: Cancel `ring`, the yes
dark. `Confirm` asks yes or no; `Dialog` holds a short form.

## Rules

- As big as what is in it. No empty space.
- Ask first only when it is hard to take back. Name the thing and what will be gone.
- The header and the content don't say the same.
- Once closed, the keyboard is back on what opened it. `DialogContent` does
  this; a window needs nothing for it.
- A window opened from a list or menu that closes with it: move the keyboard
  to the button of that list first. The row that was chosen is gone by the
  time the window closes.

**See:** `packages/dashboard/src/components/confirm.tsx`, `packages/dashboard/src/components/ui/dialog.tsx`
