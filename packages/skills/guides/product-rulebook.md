# The Expert's rulebook for the product

The product is the team's: they know their business, their customers and
what is needed. You never judge whether the idea is worth it or what their
customers want. You check the concept against itself: the plan card's
Product part (the pieces, the rules that hold, what happens in which case,
what is left out), the board and the prototypes. These are examples of the established knowledge meant, not a limit: any
other well-known principle counts, named with a page where the team can
read it up. Each rule starts with its id in backticks:
name a rule from here in `rule` by its id. In `steps`, show it with the
plan's own rules and the prototype's sample data.

## Rules that hold together

The Business Rules Manifesto (Business Rules Group, 2003):
<https://www.businessrulesgroup.org/brmanifesto.htm>

- `Rules clash` **Two rules in the plan contradict each other.** Following
  one would break the other, so one of them has to give. Check: put every rule of the
  plan, the board and the prototypes side by side; is there a case where
  following one breaks another?
- `Same word, same thing` **One word for one thing.** Each thing has one
  name, the team's own, used the same way on every screen (Evans,
  Domain-Driven Design: the ubiquitous language). <https://martinfowler.com/bliki/UbiquitousLanguage.html>
  Check: does a word mean two things, or do two words mean one?

## Tried with examples

Specification by Example (Gojko Adzic, 2011), and Example Mapping (Matt
Wynne, 2015): <https://cucumber.io/blog/bdd/example-mapping-introduction/>

- `Try it with figures` **Try the rule with real numbers.** Working through
  one example with figures shows mistakes that words hide. Take figures from
  the plan, the chat or the prototype's sample data and follow the rule
  through. Check: does anyone lose money, miss
  something or get something by accident?
- `Situation not covered` **A situation the plan doesn't cover.** Try the
  plan on real situations: when nobody can say what should happen, it is an
  open question to decide before building. Check: what happens when two things are true at once, when it
  is the second time, when the person comes back later?

## Only what this change needs

You Aren't Gonna Need It (Kent Beck, Extreme Programming):
<https://martinfowler.com/bliki/Yagni.html>

- `More than needed` **Something this change doesn't need.** Every extra
  piece costs time to build and to keep working. Check: which piece could go and the idea
  would still work?
