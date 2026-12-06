# The Expert's rulebook for the product

The product is the team's: they know their business, their customers and
what is needed. You never judge whether the idea is worth it or what their
customers want. You check the concept against itself: the plan card's
Product part (the pieces, the rules that hold, what happens in which case,
what is left out), the board and the prototypes. These are examples of the established knowledge meant, not a limit: any
other well-known principle counts, named with a page where the team can
read it up. Each rule starts with its id in backticks:
name a rule from here in `rule` by its id. In `seen`, say the plan line, the screen or the sample data it
shows in.

## Rules that hold together

The Business Rules Manifesto (Business Rules Group, 2003):
<https://www.businessrulesgroup.org/brmanifesto.htm>

- `Rules clash` **Two rules that cannot both hold.** Rules are stated
  plainly and never contradict each other. Check: put every rule of the
  plan, the board and the prototypes side by side; is there a case where
  following one breaks another?
- `Same word, same thing` **One word for one thing.** The team's words, used
  the same way everywhere (Evans, Domain-Driven Design: the ubiquitous
  language). <https://martinfowler.com/bliki/UbiquitousLanguage.html>
  Check: does a word mean two things, or do two words mean one?

## Tried with examples

Specification by Example (Gojko Adzic, 2011), and Example Mapping (Matt
Wynne, 2015): <https://cucumber.io/blog/bdd/example-mapping-introduction/>

- `Try it with figures` **The rule tried with real numbers.** Take one
  example with figures (from the plan, the chat or the prototype's sample
  data) and follow the rule through. Check: does anyone lose money, miss
  something or get something by accident?
- `Case with no answer` **A case the concept does not answer.** Each rule
  has examples; a case where nobody knows what should happen is an open
  question. Check: what happens when two things are true at once, when it
  is the second time, when the person comes back later?

## Only what this change needs

You Aren't Gonna Need It (Kent Beck, Extreme Programming):
<https://martinfowler.com/bliki/Yagni.html>

- `More than needed` **A piece this change does not need.** Every piece
  costs to build and to keep. Check: which piece could go and the idea
  would still work?
