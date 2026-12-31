# Relations, order and Merge

Read this from [factory](SKILL.md), in a session of your own with the owner.

- **Relations between cards:** `card depends <number> --on <number>` when a card can only be built after another.
  `card replace <number> --by <number>` when another card does it now (it is closed with a note on both, so it stays findable; delete a card only when the person asks).
  `card show` lists a card's relations (several numbers read several cards at once), `card list` marks the cards that wait, and the builder doesn't start a card before the cards it depends on are done.
- **Order:** the builder takes ready from the top. When the owner asks, `card order <number> --first` (or `--after <number>`); never to put your own card first.
- **Merge:** only on the owner's word for that card: `npx software-factory card merge <number>`.
  The running factory brings main in, settles a clash, runs all tests and merges, on the spot.
  It refuses a card that needs a person or is broken: tell the owner why,
  and add `--anyway` only when they say to merge it anyway.
