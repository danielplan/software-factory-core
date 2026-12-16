# Card #628: Topic stories for Signals

Card: https://github.com/danielplan/software-factory-core/issues/628

Prototype: `proto/X-36-a` (`topic-stories.tsx`, `sieve-view.tsx`, `source-chips.tsx`).

## Plan and checks

Built on today's Sieve (`sorter.ts`, `sort.ts`): a "signal" of the card is today's
sorted thing (`SortGroup`), its evidence is today's `KobbleSignal`s (words, source,
place never rewritten). Nothing new in the store besides three fields on a thing.

1. Core `sort-schemas.ts`: a thing gets `topic` (a name, none = "Not sorted yet"),
   `about` (short description) and `detail` (longer free text), all with defaults, so
   an older `.sorting.json` reads as before with every thing in "Not sorted yet"
   (this is the card's migration: nothing for a company to do by hand, so none in
   `upgrade/migrations.ts`).
2. Server filing (`sort.ts`, guide `sorter.md`): Sieve files each new quote into an
   existing thing (`joins`) or a new one, and a new thing into an existing topic or a
   new one (`topic`). The kind follows the type: only a bug is handed off.
3. Server describing (`describe.ts`, guide `describe-signal.md`): after filing, one
   Claude call per touched thing (new, or with new quotes) writes its title, short
   description, longer description and type from all its evidence. Untouched things
   are not rewritten. A call that fails keeps the words there were.
4. Dashboard: the page shows signals in folding topic groups (`topic-stories.tsx`),
   one row per signal: round type icon, title, short description, Explore, Hand off
   (bugs only), Dismiss; opened: the longer description then "What we heard" with
   each quote's source icon, kind (User words, Team note, Test finding, App event)
   and where. "Add interviews or notes" at the right end of the title line, and one
   grey "Hand off N bugs" left of it when two or more.
5. Removed: the two groups Ready to hand off / To explore, the card's ⋯ menu (moving a
   thing to another kind: the type decides) and the plan lines in an opened thing.

Checks: server `sort.test.ts` (filing, topics, derived kind, describing only touched
things, failing describe keeps words, older file reads in Not sorted yet); dashboard
unit tests for topic groups, voice kinds and the bug count; states of the page looked
at in the browser.

## Reach

- `.sorting.json` is read by the Signals page, the Home block (counts), hand-off and
  exploration (`actions.ts` uses `group.why`) — `why` stays.
- Words in en/it/de `signals.json`.
- Docs: `docs/reference/features/sieve.md`, `sieve-rows.md`, the guides.

## Decisions

- Kind follows type (`bug` = hand off), so the ⋯ menu and `group/move` are gone.
  Dismiss and Sieve's proposals (merge, split, rename) stay as they were.
- Bolt's plan for a bug is still made before it is shown (an existing cost, not a
  new service); a bug with no plan can still be handed off (the card has no plan).
- The card's "migration" is the schema's defaults: a thing from before reads in
  "Not sorted yet", nothing for a company to do, so no `migrations.ts` entry.

## Result

Built and looked at: topics, rows, opened rows, Hand off N bugs, phone width, long
values, a real Go through them on the demo's seven signals (a backlog idea and a
usage event joined into one signal; types, topics and words written by Claude),
Hand off 2 bugs (both leave). Screenshots: `issue-628-*.png`.
Not looked at: slow load, the Board gallery (no board card changed), a long
interview run.

## Refactor

Reviewed the diff against its callers: the server filing and describing path, the
dashboard rows and the hand-off button. Boundary checks: `check:borders:dashboard`
clean; `check:borders:server` shows 5 violations in `environment/open.ts` and
`check.ts`, files this card did not touch. Only the two header comments of `sort.ts`
and `sorter.ts` were out of date (they still told of the menu and of "what to do with
each thing"); fixed. No behaviour changed.

Later: `SortGroup.kind` and `moved` are now derived from `type` / only set by
proposals; removing them needs a read-compatible schema step of their own.

## Check (feature check, a checker that did not build it)

Tried in the running copy (page 20098, server 20099, demo project Acme), at 1280 wide and
390 wide. Claude's answers were the core's real ones (no stand-in is declared for it): the
runs below went through the real filing and describing. States the product cannot make by
itself (failing, empty, busy, older file) were made by changing the signals answer in the
browser, which the page reads whole.

### Proof

It works as intended: all 14 promises proven. (Slow load: proven as the page's reading state; see 13.)

1. **A signal sits in a topic group and shows title, short description, with evidence.** Did: Signals → Go through them on the 7 new signals. Saw: six signals in four folding topics (Basket and paying, Delivery, Ordering again, Look of the shop), each with title and two-line description. ![sorted](factory/runs/issue-628-check-sorted.png) Proven.
2. **Opened, a longer free-text description, then "What we heard" with each quote word for word, source icon, kind, where, when.** Did: opened all six. Saw: three-paragraph free text each, then quotes such as “I put gloves in the basket, closed the shop and came back later: the basket was empty.” · Test finding · Mia's test · Nov 15, with a flask icon; “The Pay button does nothing on my old tablet.” · App event · In the app · Nov 30. ![open](factory/runs/issue-628-check-open-all.png) Proven.
3. **All sources feed the same topics; joins across sources; persona tests are Test finding.** Saw: "People cannot order the same things again in one go" holds a Team note (Backlog #50) and an App event (Usage), under one signal; Mia's test quotes read Test finding. Proven (the join is one, the card's "about 6" was for the trial's material, not this demo's seven).
4. **Round type icon in front of each signal (bug, wish, feedback) in the page's type colours.** Saw: red bug icon, yellow bulb for wishes, orange speech icon for feedback. Proven.
5. **Explore on every signal, Hand off on bugs only.** Saw: bugs show Explore + Hand off + dismiss; wishes and feedback show Explore + dismiss. ![sorted](factory/runs/issue-628-check-sorted.png) Proven.
6. **Hand off moves the signal to Done.** Did: Hand off on "The Pay button does nothing on an old tablet". Saw: it left the topic, Done shows it with "Card #902", the Signals count fell 7 → 6, no console error, request `group/handoff` answered 200. ![handoff](factory/runs/issue-628-check-handoff.png) Proven.
7. **Explore moves the signal to Done and opens the exploration.** Did: Explore on the dark-look wish. Saw: opened exploration X-7 with the evidence on the board; back on Signals, Done lists it with "Exploration X-7". ![explore](factory/runs/issue-628-check-explore.png) Proven.
8. **Dismiss stays as today and lands in Done.** Did: × on "Delivery does not make clear…". Saw: left the topic, Done lists it "Dismissed". ![dismissed](factory/runs/issue-628-check-dismissed.png) Proven.
9. **New evidence about a handed-off thing makes a new signal; the old stays in Done.** Did: Add interviews or notes → Message "Same here, the Pay button does nothing on my old tablet…". Saw: a new signal "The Pay button does nothing on an old tablet" +1 new, with its own Add to #902 button; the old one still in Done with Card #902. ![new evidence](factory/runs/issue-628-check-new-evidence.png) Proven.
10. **"Add interviews or notes" at the right end of the title line; one grey "Hand off N bugs" left of it, shown from two bugs, handing off every bug on the page.** Saw: with 2 bugs "Hand off 2 bugs" is there and goes when one bug was left; with 3 bugs (after adding an interview) "Hand off 3 bugs" → clicked: all three became Cards #903, #904, #905 in Done, the button went. ![all](factory/runs/issue-628-check-handoff-all.png) Proven.
11. **A long quote and long values hold.** Did: pasted a 90-word quote; the page keeps the quote as an excerpt of the words said (word for word), shown whole; made 42 signals with long titles, 160-letter descriptions and long topic names. Saw: titles wrap, buttons stay on the right, no overflow at 1280 or 390 wide (phone: buttons become icons). ![busy](factory/runs/issue-628-check-state-busy.png) ![phone](factory/runs/issue-628-check-state-busy-phone.png) ![long quote](factory/runs/issue-628-check-long-quote2.png) Proven.
12. **Service failing keeps what was there and says so; empty state; first visit.** Did: answer with a problem set; answer with no signals; the very first visit (7 new signals, none sorted). Saw: red "Sieve could not go through them" + the reason with the signals and Done kept; the page's existing empty page; the stack "7 new signals · Go through them". ![failing](factory/runs/issue-628-check-state-failing.png) ![empty](factory/runs/issue-628-check-state-empty.png) ![first visit](factory/runs/issue-628-check-start.png) Proven.
13. **Slow load.** Did: a real Go through them (about 90 seconds); and an answer delayed by 6 seconds. Saw: during the run the stack says "Sieve is reading…" with the sources' icons (the prototype's slow-load state); the page itself shows nothing under the title until its first answer comes, as on main. ![slow](factory/runs/issue-628-check-state-slow.png) Proven for the reading state; the blank wait before the first answer is not new (see Later).
14. **Older groups read in "Not sorted yet", nothing lost.** Did: answer with no topic, no description, no type. Saw: one "Not sorted yet" group, rows show Sieve's earlier one-line reason as description, Explore only. ![not sorted](factory/runs/issue-628-check-not-sorted.png) Proven.

Board gallery: no board card changed in the diff, so it was not opened (the card asks for it only for a card change).

### Journeys

1. **A person wants to see what Sieve made of the new signals.** Signals → Go through them → opened each signal. Real run, ~90 s, reading state shown, then six signals; no failed requests (`signals/sort` 200). Console: the same two Sprocket-dock nested-button errors that are on every page of main (not this card's files).
2. **A person wants to act on signals.** Hand off, Explore, Dismiss, Hand off N bugs (proofs 6–10). No failed requests.
3. **A person wants to add an interview and have it filed.** Paste (90-word quote, two bugs) → Sieve read and filed it into the existing topic as two new bug signals with "+1 new"; chip "Interview" filters the page (and the Hand off N bugs count follows the filter).
4. **A person wants to see the hard states** (proofs 11–14), at 1280 and 390 wide.
5. **In reach, not in the card: Home's Signals block and the sidebar count.** They read the same file. Home shows "4 new" with the raw signal titles; the page shows 3 signals. Same as on main (they count the quotes waiting, not the signals); not changed by this card.

### Fixed while checking

Nothing.

### Later

- Home's Signals block and the sidebar badge still count single quotes ("4 new"), the page now shows signals (3); worth one number everywhere.
- The Signals page shows nothing under its title until the first answer arrives (a slow server): as on main; a small "Sieve is reading…" style placeholder would fit the page.
- A topic folded by hand opens again when a filter chip removes the topic from view and back.
- Pasted text added as a "Message" is named "Interview" in the filter chips.

## Knowledge base

Written: `docs/reference/features/sieve.md` and `sieve-rows.md` (topics, signals, the
type deciding Hand off, Hand off N bugs) and four lessons in `docs/reference/lessons/signals-rows.md`
(Hand off counts what can go, a new field gets a default, Go through them in the demo is a
real Claude run, the stand-in's answer order). Nothing for the core's design guide: the
type icon reuses the page's existing type colours. No decision record: no choice here
changes an earlier decision.
