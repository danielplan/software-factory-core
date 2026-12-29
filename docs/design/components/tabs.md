# Tabs

[Knowledge base](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how is too much on one page split up?

**Use it for:** A page or panel holds several themes that don't belong together.

**Instead:** for one list in another order, a filter; for places with their own address, the sidebar's [pages](../patterns/page.md).

## Examples

```tsx example: The tabs of a card's panel
<Tabs
  defaultValue="card"
  className="w-full max-w-[290px] rounded-xl bg-card shadow-card"
>
  <TabList working count={3} />
  <TabPanel
    value="live"
    className="px-5 py-4 text-[13px] text-muted-foreground"
  >
    Bolt is running all tests.
  </TabPanel>
  <TabPanel
    value="card"
    className="px-5 py-4 text-[13px] text-muted-foreground"
  >
    The order list forgets its filter.
  </TabPanel>
  <TabPanel
    value="activity"
    className="px-5 py-4 text-[13px] text-muted-foreground"
  >
    3 notes from the factory.
  </TabPanel>
</Tabs>
```

## Good and not

```tsx good: Three tabs: Live, Card, Activity
<Tabs defaultValue="live" className="rounded-xl bg-card shadow-card">
  <TabList working count={0} />
</Tabs>
```

```tsx not: One long panel to scroll
<div className="grid h-24 w-full max-w-[200px] content-start gap-2 overflow-hidden rounded-lg bg-card p-3 shadow-card">
  <Line className="w-full" />
  <Line className="w-3/4" />
  <Line className="w-full" />
  <Line className="w-2/3" />
  <Line className="w-full" />
  <Line className="w-4/5" />
</div>
```

```tsx not: The chosen tab a dark block
<div className="flex gap-1">
  <Button size="sm">Live</Button>
  <Button size="sm" variant="ghost">
    Card
  </Button>
  <Button size="sm" variant="ghost">
    Activity
  </Button>
</div>
```

## Sizes and kinds

Along a panel's top, or at a page's side for its sections.

## Rules

- Few tabs, each a clear theme.
- A page's sections are tabs at the side, each with its own address; on a phone they wrap above the page. A panel's are along its top.

**See:** `packages/dashboard/src/extensions/factory/panel-tabs.tsx`
