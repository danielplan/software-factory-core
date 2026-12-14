# Planned cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what is a Planned card, who makes one, and how does the builder come to build it?

**Planned** is a label on a To do card, not a column
([decision 0086](../../decisions/0086-one-page-per-stage.md)): agreed big
work that waits. The cards sit above the other To do cards, each with its
estimate (read from the card's "Estimate" line) and **Let in**. The builder
skips a Planned card (`builder/decide.ts`, label `factory: planned`,
`cards/cards.ts`); **Let in** (`POST /api/work/let-in`, `card-controls.ts`)
takes the label off, and the card is built in its turn. A hand-off whose
estimate is over the team's limit makes its card Planned
([explorations](explorations.md#the-hand-off)); a person can also label a card by hand.
