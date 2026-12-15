# Card #595: Signals page: the rest of the X-24 design

Card: https://github.com/danielplan/software-factory-core/issues/595

## Plan and checks

The card's agreed plan, built in place on today's Signals page
(`packages/dashboard/src/extensions/signals/`). No new routes or data.

1. Logic apart from the components, tested: `thing-groups.ts` (the two groups,
   Hand off N's count, who said a thing, a card's second line, the stack's
   sources) in `test/thing-groups.test.ts`.
2. Words in the three languages (`signals.json`): the new texts in, the unused
   ones (counts, Sieve's "I found N things" line, "To decide", "Bolt has a
   plan.", "Test more personas") out.
3. Cards, groups, stack, open card, chips and Add, as the card lists.
4. Docs: `sieve.md`, `sieve-rows.md`, `signals.md`, `design-motion.md`, the
   lesson line on Hand off N.
5. Looked at on screen, desktop and phone, with both groups and a stack.

## Reach

- `PillButton` (`sieve-bits.tsx`) is used only by the Signals page; its `dark`
  prop became `tone` (grey, outline, blue).
- `signals.add.button` is used by the top button on every state of the page
  (sieve view and the signal-picked page): now one shared `AddButton`.
- `BeforeLaunch` is used by the sieve view and by the picked-signal page;
  with signals in it shows only the personas in a test, never the
  "Test more personas… connect Acme" line (the line stays on the empty page).
- `animate-reading` (three pulsing dots) was only used by Sieve's list; gone
  from `index.css`. New animations are in `motion.css`.
- Nothing else shows `signals.sieve.*` words that were removed.

## Decisions (cheap to change, not in the plan)

- **Which group a thing is in:** by kind. All things to hand off are in
  **Ready to hand off**, including one Bolt is still planning (its card says
  "Bolt is planning it…" in place of the source line, and has no Hand off
  button yet) and one that is already on a card ("Add to #N" when opened).
  **Hand off N** counts only the ready ones (a plan, Bolt not planning it).
- **"Bolt is planning it…"** shows on the thing's own card, not in the stack:
  Bolt plans after Sieve has sorted, so the stack is gone by then.
- **Chip counts removed too** ("no counts anywhere"). Chips keep their order
  of first appearance. With nothing sorted yet there is nothing to filter, so
  no chips show; Add interviews or notes stands alone.
- **The stack ignores the filter:** it always shows the real count, as
  Go through them reads all of them.
- **People:** a persona counts once however often they said it; a signal from
  no persona is one person ("N people said it").
- **The "Test more personas…" line:** removed whenever signals are in, the
  connect-the-app sentence with it; the empty page keeps it.
- **"Dismissed on … heard again from N"** stays on the card (it is rare and
  says something the team needs).
- **Quotes** stay in the opened card under the plan lines / faces.
- **Conversation.md** of X-24 is not in this copy (explorations stay out of git),
  so the card's text was the source.

## Refactor review

Reviewed the diff of the dashboard's Signals parts (`bf1ec7cb..HEAD`), their
callers (`signals-page.tsx`, `sieve-view.tsx`, `sieve-things.tsx`) and the
tests. The splits hold their own responsibilities: `thing-groups.ts` (logic,
tested), `thing-group.tsx` (fold), `new-stack.tsx`, `thing-about.tsx`,
`add-button.tsx` (one button for both states of the page), `PILL_TONE`
shared by the pill and the quick actions. Changed: `SieveFace` lost its
`small` size, which nothing used any more. No library fits the fold (a CSS
grid transition plus `inert` is what the platform gives). Nothing else worth
changing; no new behaviour. Checks: type check, lint, knip, format on the file.

## Result

Built all of the card's UI; checked by `thing-groups.test.ts`, `i18n.test.ts`
(three languages, same keys), type check, lint, knip, docs check.

![The sorted page: stack above two groups](factory/runs/issue-595-sorted.png)
![The stack](factory/runs/issue-595-stack.png)
![Opened cards: plan lines, already on a card, faces and count](factory/runs/issue-595-open.png)
![Phone](factory/runs/issue-595-phone-reading.png)
![Phone with To explore folded](factory/runs/issue-595-phone-folded.png)

Looked at in the browser (the copy's demo project with a made-up sorting
file): the stack, both groups, folding, opened cards, the phone. The reading
state was shown by answering the page's request with `sorting: true` (the
three animations run; with reduced motion all three are `none`).
Not tried: Hand off N and Go through them against the real server (they need
Bolt and Sieve, a Claude key and the board).

## Check (feature check, a checker that did not build it)

Checked against the card's text (no prototype), in the running copy (demo
project Acme, desktop 1280 and phone 390). Sieve and Hand off ran for real
in the demo project: no stand-in was needed. The two "Add and let Sieve read"
and "Go through them" runs finished; Hand off 2 made cards #50 and #54.

### Journeys

1. **A person wants to go through the new signals.** Steps: open Signals
   from the sidebar (7 new), click Go through them. Happened: one stack (a card
   with two peeking behind it) with Sieve's face, "7 new signals", the source
   icons and a blue Go through them; no list of signals; no counts. Click:
   "Sieve is reading…" replaced the count and button, the back cards shifted
   and a blue light swept the front card; no pulsing dots. When Sieve was done
   the stack went and the sorted page showed. No console errors from the page.
   ![the stack](factory/runs/issue-595-check-first.png)
   ![reading](factory/runs/issue-595-check-after-wait.png)
2. **A person wants to see what was sorted and hand it off.** Steps: look at
   the sorted page, filter by Backlog, clear it, click Hand off 2. Happened:
   filter chips sit under the title with the blue Add interviews or notes beside
   them, no counts; two groups "Ready to hand off" (grey Hand off, outlined
   Explore, small X, green check on the icon) and "To explore"; second line is the
   source and "2 people said it"; Hand off 2 sits at the right of the Ready title,
   shows only while two or more are ready (gone with the Backlog filter, which left
   one) and sent both at once with no question (two POSTs, both 200): both appear
   under Done as Card #50 and #54, the Ready group went away with them, and the
   chips of the sources that were gone went too.
   ![sorted](factory/runs/issue-595-check-sorted.png)
   ![filtered](factory/runs/issue-595-check-filter.png)
   ![after Hand off 2](factory/runs/issue-595-check-handoff.png)
3. **A person wants to read a thing before deciding.** Steps: open a ready
   thing and a thing to explore. Happened: the ready one shows What happens / Why /
   What changes / How we check it, then the quote; the explore one shows "1 person
   said it" with the face, then the quote; no "To decide" line, no "Bolt has a
   plan" sentence. Opening one does not close the other.
   ![opened](factory/runs/issue-595-check-open.png)
4. **A person wants to fold a group.** Steps: click the To explore title.
   Happened: the cards fold away and the chevron turns; clicking again opens.
   ![folded](factory/runs/issue-595-check-folded.png)
5. **A person wants to add a note after a sort.** Steps: Add interviews or
   notes, paste text, Add and let Sieve read. Happened: the stack came back above
   the groups with "Sieve is reading…", then two new things appeared (one with a
   plan in Ready, one to explore) with a "+1 new" mark; Explore on a thing with an
   exploration opened /explore/X-1 and Back came back; the dismiss X moved a thing
   to Done as Dismissed.
   ![stack above the cards](factory/runs/issue-595-check-stack-after-sort.png)
   ![after the second sort](factory/runs/issue-595-check-after-second-sort.png)
   ![dismissed](factory/runs/issue-595-check-dismissed.png)
6. **A person wants to use it on a phone (390 wide).** Happened: same order,
   groups fold, buttons show only their icons, cards wrap long titles, nothing
   overflows.
   ![phone](factory/runs/issue-595-check-phone.png)

Console: only two errors, both from Sprocket's closed bar (a button inside a
button), which this card does not touch; no failed requests.

Reach: the sidebar's Signals count (7, then 4) is unchanged by the card and still
shows a number; the card says no counts on the page.

### Not checked

- Reduced motion for the stack (relied on the builder's note that all three
  animations are `none`); the reading state itself was seen moving.
- "Bolt is planning it…" on a card (Bolt planned too fast to catch).
- The card's "page test" is the logic test `thing-groups.test.ts` (the dashboard
  has view-model tests, no component tests); the screen was clicked through
  instead.

### Later (not worth a round)

- Each card still carries the older "+1 new" mark when Sieve joined a signal
  to it later; the card says "no N new counts" about the page's totals, so it was
  left, but the owner may want it gone too.
- Sprocket's bar has a button inside a button (console error on every page).

## Knowledge base (record-learnings)

- `docs/reference/design-lists.md` (new, linked from `design-system.md`): the rule for a list of sorted cards
  (own compact cards, folding groups, grey and outlined pills, one blue
  button, no counts, a stack for a pile of new things).
- `docs/reference/lessons/signals-rows.md` (new, split from
  `building-the-page.md`, which was over 1,200 words): the row lessons, plus
  two from this run (a design chat that was never saved is not built; Hand
  off N counts only what is ready). Listed in the lessons index.
- Already updated by the build: `design-motion.md`, `sieve.md`,
  `sieve-rows.md`, `signals.md`.

## Later (for the factory core, written without names)

- Suggestion: a design shaped over many rounds in an exploration's chat must be
  written to the card (or saved on the prototype branch) before the card is
  built; the chat is not in git, so a build can only use what the card quotes.
  The cause of the unsaved rounds was handed off separately; unverified here.
