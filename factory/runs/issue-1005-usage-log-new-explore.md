# #1005 The usage log keeps recording the new Explore

Card: https://github.com/danielplan/software-factory-core/issues/1005
(plan agreed by the owner, 2026-12-25). No prototype. The Kobble version per
line and the log being on by default came with #1006.

## Plan and checks

1. One exploration can be followed from the first message to what was sent,
   out of the log's folder alone (server test `usage-follow.test.ts`).
2. Card events (made, changed, gone back to, put away, brought back, who),
   taps, drawn or added things with their files.
3. Plan text and who; what was sent; send choices; ticket number.
4. Talk lines logged when said, not when the turn ends.
5. Expert called, looked, point states, read before sending.
6. Running app: a patch per version, each address opened with its pictures.
7. `our-way.md` and own files: once per exploration, and on change.
8. A test fails when something of an exploration is saved past the log.
9. Setting's words in en, it, de; the feature page lists every event.

## Today's events and what becomes of them

| Event | Now |
| --- | --- |
| created, renamed, idea, status, handed-off | kept (handed-off also names all cards of a split) |
| you-said, kobold-said, tinker-said, expert-said | kept, written when said |
| ask-shown, ask-answered | kept |
| board | kept, beside the new card and thing events |
| prototype-asked, prototype-made, prototype-agreed | kept; the patch now comes with `app-changed` |
| prototype-opened | kept, also when no picture could be taken |
| concept-explained | kept (only boards of before make concepts) |
| version-restored | kept, now with who |
| main-brought-in, main-not-brought-in | kept |
| expert-asked | kept (the Expert's question is switched off) |
| point-decided, house-rule-* | kept |
| expert-jumps-in, variant-chosen | gone with #985: no switch, no variants |

## Reach

`LoggedStore` (every exploration save), `talks.ts` (talk while working),
`board-acts` callers (who), `plan-text.ts` (who), the Explorations page (one
new quiet call for an opened address), the setting's words.

## Not in this card

A page that shows the log, collecting logs, recording screen or voice,
Signals, the Factory.

## Built and checked (2026-12-26)

All nine steps. `LoggedStore` (`packages/server/src/kobble/logged-store.ts`)
takes every save; the events are in `usage-board.ts`, `usage-talk.ts`,
`usage-own.ts`; the list of events is `docs/reference/features/usage-log.md`.

- Tests: `usage-follow`, `usage-lines`, `usage-saves`, `usage-log`, the
  explorations and Expert tests; type check and lint.
- In the running copy, real AI: a new exploration from the first message to
  ticket #916, 25 lines, all with version 0.16.8, the plan sent in the log.
  The setting read in en, it and de (`issue-1005-setting.png`).
- Not tried live: a running app (patch, opened address), a drawing, a put
  away card.

## Decisions

- Talk lines are logged when said, the talk is still saved when the turn ends.
- Who did it goes beside the save (`saveBoardBy`, `savePlanBy`): the board
  does not keep who put a card away.
- The made-up world's rows are not logged (not what the team did).
- The setting's about and help are said in it and de through
  `server-texts.ts`; its name and label stay English, as for every group.

## Feature check (2026-12-26)

### Journeys

1. **One exploration in the copy, real AI (X-7, "Pickup time for guests").**
   New exploration, two cards, a tap on a card, an added file, a pen drawing,
   a card changed and put away, a change in the running app, the card brought
   back and taken back a version, an address picked by name, sent as #916.
   Each step was in `usage.jsonl` with time, computer and version.
2. **Log folder read-only, then the log off:** a drawing still landed on the
   board each time and no line was written.
3. **Version changed to 0.16.99 and the server restarted** (stand-in for an
   update): earlier lines say 0.16.8, later ones 0.16.99.
4. **The setting in en, it, de.** Console errors only while the server
   restarted.

Stand-ins: a second address added to the app card's data; the version above.
The browser Kobble takes pictures with was missing on this computer
(installed with `playwright-core install chromium-headless-shell`).

### Fixed while checking

- The feature page says a named picture can be missing, and that a real AI's
  talk was tried.

### Later

- Settings' names and labels ("Usage log", "Keep a usage log") stay English
  in Italian and German, as for every group.
