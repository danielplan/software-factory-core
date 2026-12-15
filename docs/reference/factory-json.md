# factory.json

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: what does Kobble do with a setting in `factory.json` it does not know?

`factory.json` is the company file in a project's factory folder (see
[the factory folder](factory-folder.md)). Kobble reads it against
`companySchema` (`packages/core/src/company/company.ts`).

## A setting this Kobble does not know

A setting in the file that the installed Kobble does not know is dropped,
and Kobble says so instead of leaving the team to find out why it does
nothing. It happens when the file was written for a newer Kobble than the
one installed (`prototype.reset` on a Kobble from before it, say), or when a
name is misspelt (`prototype.situationz`).

- `readCompany` lists each dropped setting by its full name
  (`prototype.situationz`); the factory carries the list as
  `unknownSettings`.
- The page shows a warning above its screens naming each one, and
  `software-factory` prints a `Warning:` line for each when it starts.
- It is a warning, not a problem: the factory still starts and every known
  setting works as before.
- The fix is `software-factory upgrade`, or the right spelling. Take the
  setting out and the warning goes away.
