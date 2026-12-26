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
