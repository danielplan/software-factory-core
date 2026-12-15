# What a change reaches

Read this with [implement](SKILL.md), before you build. A change reaches more
than the card names: a screen nobody mentioned shows the same data or uses the
same part, and breaks without a test saying so. List where, so the check can
look there too.

## What to list

- **Data whose shape or limits change** (longer words, more items, a new
  state, a field that may now be empty): every place that shows it. Search
  the code for the field's name and for what reads it; each page, list,
  card, email, export or summary that prints it is a place.
- **A shared component or style** (a button, a table, a card, a token, a
  layout): its other users. Search for where it is imported or its class
  is used.
- **A rule the server keeps** that screens rely on (a limit, an order, a
  default): the screens that show what it decides.

## Where it goes

In the run file, under "Reach": one line per screen or place, with how a
person gets there and why it is in reach ("the basket's lines: shows the
product name, which may now wrap"). Write "Reach: nothing beyond the card"
when you looked and found none, so the check knows you did.

## Then look

For the screens in reach that the card does not name, take a picture of each
as it is before you change code, when the product starts within a minute or
two (`issue-<card>-before-<screen>.png` in the run's folder), and again after.
When the product keeps made-up data for its hard states (see
[demo](../demo/SKILL.md)), open the screens on that. The check compares them.
