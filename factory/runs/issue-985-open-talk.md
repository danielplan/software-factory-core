# Card #985: Explore becomes one open talk

Card: danielplan/software-factory-core#985

## Done

- Piece 1: the `card` board thing, the `card` and `arrange` tools, the frame,
  taps, versions, putting away; Doodle's and the Expert's folders; cards in the
  Board gallery.
- Piece 2: Doodle runs on its folder with `card` and `arrange`
  (`doodle-files.ts`); old guides are no longer read.

## Try-out with the real AI (piece 2)

Left: today's Doodle. Right: cards with no type. Same five first messages.

![Old beside new](issue-985-try-old-new.png)

Judged good enough on the first try: each card is understood without the talk,
they look like one product, none is broken, each asks one question a non-builder
can answer. Left to improve: cards were narrow, so two ways stacked.

Also done: cards set side by side widen; a card that stops is told to Doodle
with the next words (`broke` act). Checked in the browser: Bigger, the version
before and newer, "1 other, show it", Bring back, phone width without sideways
scroll. Not checked: German and Italian on screen, keyboard, a broken card live.

Also done (second session): the Doodle and Expert buttons open the panel
Sieve has (`components/agent-panel.tsx`, `GET /api/kobble/explorations/agents`);
the Expert reads its folder before its old guides; "What do you mean?" and
"What would you do?" (with "Do that") under Doodle's question (`ask-helps.tsx`),
tried with the real AI. The running app is the `prototype` thing on the board
(its states are the named addresses): kept as it is rather than moved into
`card`, to say in the pull request.

- Piece 4: the plan is one text (`plan-text.ts`, `plan-view.tsx`); Doodle
  writes it with the real AI, a person edits it, a picture chip shows its card.
- Piece 5: the Expert reads at sending (`last-read.ts`); found points offer
  "Let's settle it" / "Let Bolt decide"; tried with the real AI (it found the
  never-said line and the gap). `kobble hand-off` prints the finding.
- Piece 6: Plan/Board switch, "Show me" and stacked cards on a phone, a line
  in the talk linking the card. Phone checked without sideways scroll.

![Doodle wrote the plan](issue-985-doodle-wrote-plan.png)
![The Expert at sending](issue-985-sending-found.png)

## Piece 7, done

- The Expert looks unasked only as its SKILL.md description says (Doodle reads
  it with `call_expert`); no code triggers. Its switch is gone; the upgrade
  (0.16.8) writes "No Expert before I ask." for a team that had it off.
- Gone as the plan's table says: Get Expert opinion buttons, "Yours", "Taken
  in", Looks right, Keep and Undo, topic groups. Old boards' choices and
  sketches are only read and hold the hand-off back no longer.
- Decision 0985 and the feature pages; Bolt's plan skill reads the new form.
- Tried with the real AI on an old exploration: a new card, the our-way line
  ("phone screen") followed, the Expert called unasked before the first card.

![An old exploration goes on](issue-985-old-exploration-goes-on.png)
![An old board, only read](issue-985-old-board-read-only.png)

## Open traps

- Nine copy-server/feedback tests fail only when the whole server suite runs
  at once; they pass alone.
- The demo project the running server reads is the copy
  `card-985-demo-server/`, not `examples/`.

## Where old lessons go

The whole list: [issue-985-lessons.md](issue-985-lessons.md).

## Feature check, round 1: sent back

The change list is in the checker's finish. Made in the demo project: X-7 "No
surprise at pickup" (sent as #913), test cards on X-3.

### Journeys

1. **A new idea from somebody who does not build software.** New exploration,
   the message, the question, "What would you do?", "Both". Doodle drew free
   cards and wrote the plan. The Expert's point shows Leave it and Why?.
   ![board](issue-985-check-board.png)
   ![the Expert's point](issue-985-check-expert-point.png)
2. **The plan.** Clicking a paragraph does nothing; no pictures; an estimate
   line on top. ![plan](issue-985-check-plan.png)
   On a phone the talk covers half of it. ![phone](issue-985-check-phone-plan.png)
3. **The panels.** Files and tools show; the name in the talk opens nothing;
   the example card is cut off. ![panel](issue-985-check-doodle-panel.png)
   ![example card](issue-985-check-example-card.png)
   ![Italian](issue-985-check-it-panel.png)
4. **Sending.** The Expert found four points; Let Bolt decide handed off #913.
   After a reload there is no Plan, Doodle or Expert button.
   ![after a reload](issue-985-check-sent-reload.png)
5. **Misbehaving cards** (written into X-3's board.json): the board goes on
   working and the page and network stay out of reach, but one endless loop
   marks every card stopped. ![broken](issue-985-check-broken-card.png)

Not compared with main.

## Fix round after the feature check (2026-12-25)

- [x] 1 Running app is a `card` with `key`/`branch`/`moments` (named addresses): core `running.ts`, server `app-card.ts`, `addresses.ts`, `run-app-*.ts`, dashboard `board/card-app.tsx`. Tools renamed to the plan's; world tools, lanes and variants gone; old prototypes read only. Seen live with the real AI (demo X-7).
- [x] 2 lessons list: [issue-985-lessons.md](issue-985-lessons.md)
- [x] 3 plan pictures: `plan-picture.tsx`, `plan-pieces.ts` (`planPicture`)
- [x] 4 click a paragraph: `plan-about.ts`, `plan-paragraph.tsx`
- [x] 5 sent keeps Plan/Doodle/Expert, read only: `changeable` (actions.ts), `board/closed.ts`
- [x] 6 broken card  [x] 7 estimate line  [x] 8 "Why?"  [x] 9 Let Bolt decide
- [x] 10 panels: `agent-buttons.tsx` (`AgentPanels`), `agent-name.tsx`, `agent-panel.tsx`
- [x] 11 phone plan full screen
- [x] docs, Board gallery `card-6` (a running-app card)

Done; next: nothing. Trap: never set `TMPDIR` inside the copy for the server
tests: `prototypes.test.ts` then finds this copy's factory and starts a real
prototype (done once by mistake, removed again).

## Later

- Candidate to split: `upgrade/migrations.ts` grows with every release and reached the size limit while main was merged in (its small file edits moved to `file-edits.ts`); the list of migrations itself could go per release.

## Feature check, round 2: sent back

The eleven points of round 1 were seen working, with three things left (the
checker's finish). Made in the demo project: X-7 "Sold out today on the start
page" (run_app, sent in German as #916), test cards on X-3.

Fixed while checking: German step line "Den Experten gefragt".

### Journeys (round 2)

1. **A new idea, made to work in a copy.** Doodle drew a card, ran the app on a
   second card with "Sold-out day" and "Normal day", called the Expert. Bigger,
   new tab and start over are there. ![panel](issue-985-check2-days.png)
2. **The plan.** A click on a paragraph puts "About: …" over the talk box; a
   picture of a plain card shows it; a picture of the running-app card shows
   only its text. ![app picture](issue-985-check2-app-picture.png)
3. **Misbehaving cards.** Only the looping and the erring card stop.
   ![broken](issue-985-check2-broken.png)
4. **Sending, in German.** The Expert's message is short; Let Bolt decide makes
   #916, which then waits for an answer and does not go to To do.
   ![finding](issue-985-check2-de-finding.png) ![ticket](issue-985-check2-ticket.png)
5. **After sending.** Plan, Doodle and Expert stay; the app card is an empty
   grey box. ![sent](issue-985-check2-de-sent.png) ![plan](issue-985-check2-sent-plan.png)
6. **Phone, German.** No sideways scroll. ![phone](issue-985-check2-de-phone.png)

## Fix round after feature check round 2 (2026-12-26)

All three done, test-first, and seen with the real AI (X-7 in the demo, #916).

- **Let Bolt decide sends it.** `ownerCheck` (`cards/readiness.ts`) is not given
  the "Left to Bolt to decide" block and is told such points are settled. The
  block now stands before the folded part for Bolt (`added`, `plan-text.ts`).
  #916 is in To do. ![to do](issue-985-r3-todo.png)
- **The app's picture.** Two causes: this computer had no Playwright browser for
  the server (`npx playwright-core install chromium`; photographs fail
  silently without it), and the version was photographed on `/` rather than the
  card's first address. A hand-off now takes the version's picture for a
  running-app card (`drawing-pictures.ts`). ![ticket](issue-985-r3-ticket.png)
- **Sent, the app card** shows that picture and "The app is not running any
  more." (`board/card-app.tsx`). ![sent](issue-985-r3-sent-board.png)

## Feature check, round 3 (2026-12-26)

The app's picture in the plan, on the ticket and on the sent card works. "Let
Bolt decide" still left a new ticket (#916) waiting when the plan's own words
called a point open; fixed here: a plan with points left to Bolt is not checked
for an owner decision (`cards/readiness.ts`). Also fixed: Bigger gives the focus
back when closed; "What would you do?" says why (the pick's line).

Made in the demo project: X-7 (running app, sent in Italian as #916, waiting),
X-1 sent as #917 (To do), X-3 linked to #49 and sent (To do), four test cards
on X-2.

1. **A new idea, made to work in a copy**, with its two days.
2. **What would you do?** ![pick](issue-985-check3-would.png)
3. **The plan with pictures.** ![plan](issue-985-check3-plan.png)
4. **Sending, in Italian.** ![sent](issue-985-check3-it-sent.png) ![ticket](issue-985-check3-ticket.png)
5. **After sending.** ![board](issue-985-check3-sent-board.png)
6. **Misbehaving cards.** ![broken](issue-985-check3-broken.png)
7. **Phone, German.** ![phone](issue-985-check3-de-phone.png)

## Feature check, round 4 (2026-12-26): the owner's three tries, and more

All three work by hand: a card's earlier version, typing in the plan, adding a
picture. Also seen: two versions back and forward, putting away and bringing
back, dropping and pasting a picture, "Show me" on a phone, a question from
building going back to the same card (#49).

Fixed while checking: a talk already under way did not follow a line newly
written in `our-way.md` (seen twice). The team's own pages now go with every
turn of Doodle's (`ownPagesNow`, `doodle-files.ts`); seen followed afterwards.

Made in the demo project: X-7 and X-9, #49 moved to To do.

Not seen live: the Expert unable to run (an oversized project file did not stop
it), sending with the board out of reach.

Later: a picture added with **Add** lands where the pointer is, on top of a
card (the placing code is unchanged from main).

### Journeys (round 4)

1. **Change a card and go back.** ![earlier](issue-985-check4-version-before.png)
2. **Type in the plan, reload, ask Doodle.** ![plan](issue-985-check4-plan-typed.png) ![used](issue-985-check4-plan-used.png)
3. **Add, drop, paste a picture, reload.** ![pictures](issue-985-check4-drop-paste.png)
4. **Put away and bring back.** ![shown](issue-985-check4-shown.png)
5. **Phone.** ![show me](issue-985-check4-show-me.png)
6. **A question from building.** ![question](issue-985-check4-question.png)
7. **A line in our-way.md.** ![before the fix](issue-985-check4-our-way-old.png) ![after](issue-985-check4-our-way-fixed.png)
