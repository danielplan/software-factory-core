# The page left open

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps came with a page that stays open while Kobble updates itself, and with the lists it reads?

How it works is on [the after-an-update page](../features/after-an-update.md);
these are the traps met building it
([card 583](../../../factory/runs/issue-583-open-page-survives-update.md)).

- **A rebuild replaces every hashed file, so a lazy load can hit a gone file.**
  The live stream reloads a page only when its connection returns; a part
  loaded later (diagrams, the canvas layout) asked for a chunk that was gone
  and waited, or showed a blank part. Keep: handle Vite's `vite:preloadError`
  (`api/stale-build.ts`), reload once per build (the tab remembers the build
  it reloaded from, not a time, so a broken build cannot loop and a later
  update still reloads), then say so in one line with a Reload button.
- **Several failed files arrive together.** The second event finds the build
  already remembered and would show the notice while the page reloads. Keep:
  the first failure marks the page as reloading, and the others do nothing.
- **A failed load must not be kept for good.** `layoutKernel` cached its
  rejected promise, so the canvas could never recover without a reload. Keep:
  a cached import drops itself when it fails.
- **A list that reads the board is slow in proportion to what it reads.** The
  explorations list read the card board (over the network, about 3 s) for
  every done exploration with remembered cards. Keep: a page that settles
  records against the board asks only about the open ones
  (`settleExplorations`), and a test asserts a done one never reads the board.
  A route test with local cards cannot show this (they answer at once): the
  unit test on the board read is the one that guards it.
- **A line above every page pushes a full-window page off screen.** A board is
  as tall as the window (`h-dvh`), so anything the frame (`app/router.tsx`)
  adds above it cuts off the chat box. Keep: a new line in the frame is left
  out of pages that fill the window, or floats over them; look at a board.
- **A tab opened by hand cannot be checked in a session without background
  commands.** The notice was checked by its unit tests only, not on screen.
