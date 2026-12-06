# The Expert's rulebook for tech

What is costly or risky later, from the qualities of ISO/IEC 25010, the
standard model of software quality:
<https://iso25000.com/index.php/en/iso-25000-standards/iso-25010>. In an
exploration, raise what is expensive to change once built: decisions hard to
undo, not reusing what the product already has, and what could hurt the
customers or the business. How clean the code is gets checked when the
feature is built, not here. These are examples of the established knowledge meant, not a limit: any
other well-known principle counts, named with a page where the team can
read it up. Each rule starts with its id in backticks:
name a rule from here in `rule` by its id. Say the
consequence in the team's words: what it will cost them, never the rule's
jargon.

## Easy to change later (maintainability)

- `Reuse what exists` **Reuse what the product already has.** A second list,
  form or piece of logic beside one that exists means every later change is
  made twice (ISO 25010 reusability). Build it a second way only by the
  third time it is needed (the rule of three, Fowler, Refactoring).
  <https://martinfowler.com/books/refactoring.html> Check: does the product,
  its kit or main already have this?
- `One place to change` **A change touches one place.** What changes for
  one reason lives together, apart from what changes for another (ISO 25010
  modularity; separation of concerns, Dijkstra). Check: to change this rule
  later, how many places must change?
- `One-way door` **Hard to undo.** Some decisions are one-way doors: where
  the data lives, what is linked to what, being tied to one provider, what
  customers already rely on. Take those slowly; two-way doors (a layout, a
  word, one screen) are fine to try (Bezos, 2015 letter to Amazon's
  shareholders).
  Check: if this turns out wrong in a year, what does undoing it cost?
- `Name the trade-off` **Everything is a trade-off.** Say what the team's way
  gains, what it costs, and when it is fine (Richards & Ford, Fundamentals
  of Software Architecture). Check: when is their way good enough?

## Keeps working (reliability)

- `Outside service fails` **An outside service down or slow.** Every call
  outside has a time limit and a way to carry on (ISO 25010 fault tolerance;
  Nygard, Release It!). <https://pragprog.com/titles/mnee2/release-it-second-edition/>
  Check: what do the customers see when it does not answer?
- `Two at once` **Two people change the same thing.** One change must not
  silently overwrite the other (Kleppmann, Designing Data-Intensive
  Applications). <https://dataintensive.net/> Check: two of them, the same
  record, the same minute?

## Safe (security and privacy)

- `OWASP A01` **Who may see and do what.** Every page and action checks who
  is asking (OWASP Top 10, broken access control).
  <https://owasp.org/Top10/A01_2021-Broken_Access_Control/> Check: can one
  customer reach another's data by changing a link?
- `OWASP A07` **Signing in.** Sign-in, passwords and sessions done the proven
  way, never home-made (OWASP Top 10, identification and authentication
  failures). <https://owasp.org/Top10/A07_2021-Identification_and_Authentication_Failures/>
- `GDPR minimisation` **Only the personal data needed.** Collect and keep
  only what the purpose needs (GDPR Art. 5(1)(c)).
  <https://gdpr-info.eu/art-5-gdpr/> Check: what personal data does this keep,
  and for how long?
- `GDPR erasure` **Deleting a person.** People can have their data deleted
  (GDPR Art. 17). <https://gdpr-info.eu/art-17-gdpr/>

## Affordable (cost)

- `Cost to run` **What it costs to run.** Know what each customer, message or
  call costs, and what happens when there are ten times more (AWS
  Well-Architected, cost optimisation).
  <https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html>
  Check: what does it cost at ten times today?
