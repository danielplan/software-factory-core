# Lessons: a server in a reused copy

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: why can a feature check in a reused copy see an earlier card's server, and how is that told apart from a broken build?

- **A server can keep running the code the copy has left.** A check's page was
  built from the card's branch, but its server had started before the copy
  switched to it, and the restart control refused it ("not owned by this
  check"), so nothing could be proven
  ([card 755](../../../factory/runs/issue-755-run-history.md)). The launcher
  takes any server that answers on a part's port as running. Keep: whoever
  needs the copy's current code stops what runs in the copy before starting
  its products, and fails on a server it did not start
  ([the products running in a step](../features/step-products.md),
  [card 802](../../../factory/runs/issue-802-stale-server-in-the-copy.md)).
- **A step's server does not reload after code is brought in.** The server was
  started before the step reapplied the card's work, so the real Doodle said it
  could not close the exploration. Keep: restart it with the step's restart
  control before trying a change in the server
  ([card 890](../../../factory/runs/issue-890-drop-again.md)).
- **A server in a launcher test counts by its folder.** A test's own server
  on a part's port is "another folder's program" unless the part's `folder` is
  the test's, and only then is it taken as running outside. A part that
  crashed is no longer running but is still the launcher's to restart
  (`launched`, [run #844](../../../factory/runs/issue-844-restart-refused.md)).
- **A made-up React product in a test ignores `commands.start`.** The
  `react-web-app` kit runs `npm run dev -- --port …`, so the test's product
  needs a `package.json` with a `dev` script that reads `--port`
  (`packages/server/test/copy-servers-fresh.test.ts`).
- **A copy's own Kobble can hold a port a test wants.** During a feature check
  one of the two `implement-products` tests failed because it wanted the port
  of that copy's running server
  ([card 802](../../../factory/runs/issue-802-stale-server-in-the-copy.md)).
- **A test's copy takes a high place.** Its places are in a folder of the run's
  own, so place 1 or 2 there means the same ports as a real copy running now.
  Keep: a test whose copy starts servers writes its place from 61 up
  ([card 620](../../../factory/runs/issue-620-copy-start.md)).
