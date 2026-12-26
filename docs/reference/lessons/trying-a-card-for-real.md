# Lessons: a card in Review, tried for real

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what did making "Try it" and "needs a live AI is no reason" teach about what the check is told, and about starting a copy for the owner?

- **What the check is told is what it knows.** #671's check never heard "The
  real AI is there" for Kobble's server: only products with a page were listed
  as started, and the server has none (it comes up behind the page). The check
  then took the builder's "needs a live AI key" as true and asked the owner for
  something it could have tried. A list of what runs counts every product that
  runs, not only those people open. Keep: one test on Kobble's own factory, a
  card that touches Doodle (`copy-products-kobble.test.ts`).
- **The check decides, never the builder, and never alone.** A reason the
  copy contradicts ("needs a live AI" where a product declares `realAi`) is
  corrected by the factory, once, to Check it again; a second check that still
  says so asks the owner, so a copy that truly cannot reach Claude is not
  checked forever.
- **One start for a product.** Try it keeps the copy running with the same
  `openScreens` the feature check uses; a second way would have drifted (the
  stand-ins, the ports, the data). The check's copy and the owner's copy differ
  only in how long they run.
- **A copy the owner opens must be a copy.** Its own folder (detached, so it
  never holds the builder's branch), its own ports, and its own home folder
  (`SOFTWARE_FACTORY_HOME`): the launcher passes the whole environment on, so a
  copy of Kobble would otherwise write the owner's own list of projects. Its page
  shows the card's number and version, so no one takes it for their own.
- **A copy needs its own settings files, made from the examples.** Try it's copy
  had none, so every product that needs a `.env` (each backend from the kit)
  failed there with "did not start"; the builder's copies had them. Both now use
  `settingsFromExamples`; the owner's own settings are still never copied. Found
  only by pressing Try it on a product with an API and a page on two ports (#708).
- **A tab is opened at the press, on a page of its own.** A browser lets a new
  tab open only from a press. Opened blank and filled later by the page that
  opened it, it stayed empty for minutes, and for good whenever that page
  missed the change (#708). A tab that shows its own page, asks for itself and
  moves itself depends on nothing else.
- **Trying a card in the demo needs a branch for it.** The demo's made-up
  cards have no pull-request branch, so Try it says the card's version "was not
  pushed yet" (the right words). To see it start, make a local branch named for
  the card in the demo project (`factory/issue-<number>`; the factory takes this
  computer's branch when the host has none) and remove it afterwards (#708).
- **A program left from an earlier try can hold a port.** In #708's check a
  stand-in program of an earlier try stayed up after its copy was taken away,
  and the next card's Try it failed with a clear reason ("did not answer", a
  line per product). Whether Stop leaves such programs behind is not settled
  (uncertain: that program was started before the check); until it is, a
  failed start with a held port means looking for a leftover first.
- **A hidden mark keeps only what it names.** `proofOfNote` rebuilds each
  promise from its known fields, so a new field (`Should see`) is lost on the
  way back unless it is read there too.
- **A check cannot prove its own fix.** The check of this card ran on the
  factory's installed version, so the prompt it had held none of the new
  sections, and only a test shows them. Say so in the Proof as "not proven"
  and name the next card's check as the place to see it.
- **The checker must not edit under a running copy.** A change saved while the
  copy's page runs takes its dev server down with it, and the rest of the check
  cannot be clicked. Fixes wait until the check has looked; then the check
  starts again from fresh products ([run of #686](../../../factory/runs/issue-686-try-it.md)).
- **A pull request can be seen in a copy.** The demo's builder with the real
  AI opens its merge request on this computer's code host; render its
  description as GitHub-flavoured Markdown to look at it at both widths. It
  stands in for GitHub, so say so. A file the checker swaps to take a "before"
  picture is committed if the card is paused meanwhile: put it back at once
  ([card 867](../../../factory/runs/issue-867-before-after.md)).
- **A stand-in `claude` must still answer `--version`.** Kobble asks for it
  before it uses the tool, so one that fails everything reads as not installed.
  The demo's pretended outage fails only a run (`-p`).
- **A full disk holds every waiting card.** The wait is shared and lasts until
  the time it names, so ending a pretended full disk frees no card at once.
- **A made-up page must keep what was done to it.** An eval page whose deleted
  data came back on reload was rightly called broken; the fault was the page's
  ([card 1041](../../../factory/runs/issue-1041-try-its-word-decides.md)).
- **Expo builds the `.env` files into the app, not only what its program was
  told** (#995). Settings given to `expo start` in its environment reach the
  bundle beside the files' values, which stay in it. To change what a copy's app
  gets, also write the copy's own `.env.development.local`. Only a real start
  and a look into the bundle showed this; the tests of the settings passed.
- **A real Try it of a scratch project inside a copy needs a port place of its
  own** (#995): `KOBBLE_COPY_PLACES` in `factory/scratch/`, with a high number
  holding the try folder. Without it the trial takes the copy's own ports and
  refuses to start beside the copy's running products.
- **A closed copy's Expo never says who is signed in** (#995): with
  `EXPO_OFFLINE=1` the manifest has no `developer.username`, which Expo Go 57
  compares with its own account. Read in Expo's code, not seen on a phone. Try
  it adds the name in `try-it/phone-door.ts`; prototypes on a phone do not yet.
- **A backend on `127.0.0.1` is out of a phone's reach** (#995): rewriting the
  app's address is not enough, connect to it at the network address.
