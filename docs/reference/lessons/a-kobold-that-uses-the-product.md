# Lessons on a kobold that uses the product by itself

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what must a kobold that starts and clicks the product on its own never forget?

- **A page that reads a core file reads its imports too.** The try-out's
  picture helpers sat in the file that also holds the result's schema, and
  that file imported `node:fs`; the page reads the schema, so the whole page
  rendered blank. Keep: a core file the page reads has no Node imports; what
  touches the disk goes in a file of its own (`try-out-files.ts`).
- **Only one thing owns the copy and the start.** Sieve asks the Factory's
  `work` plug for a copy (`inCopy`) instead of starting the product itself, so
  the feature check's ports, stand-ins and cleanup are the only ones there
  are. Keep: another kobold that needs the running product asks the same plug.
- **A result written while a run saves is not lost.** Sieve's sorting run saves
  all the things at its end, and a try-out finishes on its own time: the run
  keeps the try-out the file holds now (`keptOf`). Keep: anything else written
  onto a thing in the background goes through the same rule.
- **A failure must never read as "it works".** An answer that cannot be read,
  a product that does not start and a time-out are all "Could not try", never
  "Not seen" (`resultOf`).
- **Two copies started at once can take each other's ports.** The try-out's
  copy and the feature check's copy start their products on the same ports, so
  a check running in another copy made a try-out "Could not try" (the port was
  held). The result said why, as it should. Keep: when a try-out says the port
  was held, try again once the other copy is done; the ports are not yet
  chosen per copy. See [the run](../../../factory/runs/issue-674-sieve-tries-bugs-out.md).
- **Stop is heard late.** Stopping a running try-out took about a minute (the
  agent's own run has to end), and the row says "trying it out" meanwhile.
  Keep: a Stop on a long background run needs a "Stopping…" in the page.
- **"Seen" means the person's symptom was seen.** A try-out that found a real
  flaw but not the symptom in the signal's words (a placeholder tab title, not
  "no title") was labelled Seen. Keep: when a result's own text says the symptom
  was not reproduced, the flaw is an "other bug found", and the result Not seen.
