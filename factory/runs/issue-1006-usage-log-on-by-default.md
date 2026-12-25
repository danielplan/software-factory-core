# #1006 The usage log is on by default, and says which Kobble version was running

Card: https://github.com/danielplan/software-factory-core/issues/1006

## Agreed plan (from the card, agreed by danielplan, 2026-12-25)

- On when nothing was chosen, in new and existing projects; a chosen Off stays
  Off, also after an update.
- One line, the first time, says: it writes down how Kobble is used, for a
  study, only on this computer, nothing is sent; links to the setting; closed,
  it stays away on that computer.
- Each log line says the Kobble version. Older lines stay valid.
- Setup and Settings show On when nothing was chosen; no text says "off by
  default". The log never stops or slows anybody's work.
- The default is said once (`usage-settings.ts`); the version added once
  (`UsageLog.write`); a short decision; tests write no log next to the
  repository.

## Plan and checks

| Check | Where |
| ----- | ----- |
| Nothing chosen: on; Off (team.env or the older settings file): off | `server/test/usage-log.test.ts` |
| Notice due only while nothing was chosen; not after closing | `usage-log.test.ts`, `setup-team.test.ts` |
| Setup's switch reads On by default | `setup-team.test.ts` |
| Each line has `kobble`; a folder that cannot be written stops nothing | `usage-log.test.ts` |

## Choices made here

- The key is `kobble`, not `version`: `version-restored` already has `version`
  (a prototype's version number).
- Closed is kept per project per computer (`settings/factory.env`,
  `FACTORY_USAGE_NOTICE=closed`), not in the browser.
- The line sits in the page's own notices at the top, and is left out on pages
  that fill the window (a board): there it pushed the chat box off screen.
- A hand-written value other than `on` keeps the log off.

## Reach

- `usageFolder` (the log itself, pictures, Open with a picture): through `usageIsOn`.
- Setup's tiles (`setup-team.ts`): through `usageIsOn`; it now also reads the older settings file.
- Settings, Advanced: the field's default and help.
- No upgrade migration: nothing a company has to change by hand.

## Result

Built. Tried in the demo: the line on Home, at 390 px, its link, closing and a
reload; a message written to `usage.jsonl` with `kobble`; switched Off on
Settings, the next message was not written. Setup's "How Kobble works" screen
was not reached (it needs a run of the setup coach).

## Later

- Decision 1006: look at the default again before others than test users use Kobble.

## Check

### Fixed while checking

- After switching the log Off on Settings, the line "Kobble writes down how it
  is used" stayed until a reload. Saving a setting now reads the page's data
  again (`components/settings-card.tsx`); seen on screen.

### Journeys

1. **Nothing chosen.** Home shows the line, "Open the setting" leads to
   Advanced, the field reads On. Italian, German and a 390 px width looked at.
2. **A message to Doodle** (real AI) is written with `kobble: 0.16.7`; with the
   version raised to 0.16.8 for the check (then restored) and the server
   restarted, the next lines say 0.16.8.
3. **Off** chosen on Settings: the line goes at once, the next message is not
   written. On chosen: no line. Nothing chosen again, closed: gone after a
   reload and in a second browser.
4. **Log folder read-only:** Doodle answers as usual, nothing is written.
5. **Upgrade** of a scratch copy of the demo from 0.12.0 with Off: team.env
   still says Off.
6. **A new, empty project** added from the project picker, set up with the real
   coach: "How Kobble works" shows the usage log switched On.

Console: two errors from a demo prototype's own frame, unrelated to the card.

### Later

- The names and help of the settings groups on Advanced show in English in
  Italian and German (not new with this card).
