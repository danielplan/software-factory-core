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
