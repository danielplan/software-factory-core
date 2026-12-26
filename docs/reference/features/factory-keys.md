# Keys a product needs

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what happens when a product needs a key only its owner can get, and where the owner sets it?

A product may need a key that only its owner can get (the keys of a sign-in
with Google, a service's API key). The builder does not stop for it: it
names the key in the product's `product.json` under `setup` (the setting, a
name, why, the owner's steps, the page where it is made, the card), builds
with a stand-in from `.env.example`, and carries on
([decision 0047](../../decisions/0047-the-factory-asks-for-a-products-keys.md)).

Each key not set yet shows above the columns under **Needs setup**, with its
product, its card, its name and why. **Set it up** opens a popup from the
factory itself, with no agent: the steps, a link to the page, and a field
for the key. **Save** keeps it in the product's own `.env` (git is made to
ignore it when it did not), and a running product starts again with it. The
page never gets the value back: a key that is set leaves the list.
**Settings › Connections › Product keys** lists every key, set or not;
**Change** opens the same popup, and a new key replaces the one saved.

**Needs setup** also holds a missing [phone simulator](phone-simulator.md).

- The builder never pushes to main and never skips the git hooks. It merges
  only with Auto-merge or your Merge, only its own pull request, and
  only once every check passes on the newest main.
- Nothing in the builder, the card panel or Resolve names a code host.
- Work whose checks fail is never pushed.
- A product's key never reaches an agent: it is only in the owner's
  `.env`, which no working copy gets, and the page only learns that it is
  set.
