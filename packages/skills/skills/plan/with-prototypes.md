# Planning a card, with prototypes

Read this from [SKILL.md](SKILL.md) when the plan is for a card on the board.

When the plan is for a card on the board (the `factory` skill picked it), the person and you work it out here, on this computer, and someone else's computer may build it.

- **Prototype in the real app, on the card's branch.** During UX/UI, when screens are discussed, make a clickable prototype in the product itself, on a branch named `factory/issue-<number>` in this copy, and run it so the person can try it (give them the address);
  the [`prototype`](../prototype/SKILL.md) skill says how.
  Start from a similar page, reuse the app's own pieces and conventions, extend an existing area rather than adding a page, and open directly on the screen the card is about.
  Pretend data is clearly made up and never real people's.
  Try, don't check: no tests or lint while prototyping; change it as they react.
- **Prototype the real thing where it matters.** When the card is about what an AI agent says, asks or builds, the prototype calls the real agent, at least once: scripted answers look fine and hide weak ones.
- **Write the plan for someone who was not here, in the four steps.** Use the same headings as a hand-off card (Product, UX/UI, Architecture and design, Testing, Open points), so a plan and a spec are one thing.
  The plan in the card is all the builder gets besides the prototype:
  the goal and the journey, the screens, a section **What in the prototype is final** (and what is only a stand-in, such as made-up data or a shortcut to a screen), the parts touched and the choices with their reasons, the checks, and what is out of scope or still open.
  Name the places in the code.
- **A plan that outgrows its card.** When the plan touches the product's core concepts (its primitives) or many parts across products, ask the person whether to split it into cards that depend on each other, or to keep it together; record the choice.
- **Say early what the feature check cannot try.**
  Decide whether the card's main flow needs a signed-in account or a live AI service to be tried (a change to what the product's AI assistant says is one), and compare it with the stand-ins the product declares (`standIns` in its `product.json`) and the accounts its settings make.
  A product whose copy reaches the real AI (`realAi`) is checked against it: an AI is then no reason to be limited.
  When the check would have neither a stand-in nor the real AI, write **Feature check limited: needs sign-in** (or **needs live AI**) in the plan's Testing,
  with the reason and what the owner will try by hand.
  A product that has the stand-in (for sign-in: `standIns.signIn`, a made-up login), or the real AI for a card that touches the AI, is not limited.
  A product with none gets the stand-in sign-in from the builder, in the same card, when the card's feature sits behind sign-in: put that in the plan's Architecture and design rather than "limited".
  The check never stops the run for it and never makes an account; the card waits for the owner in Review (`check-feature`).
- **Check the board before agreeing.** Read the other cards (`card list`, `card show`): which does this plan depend on, replace or change? Propose the relations to the person and, with their yes, set them (`card depends`, `card replace`) or comment on a card the plan changes.
- **Only the person's agreement makes it ready.** When they say they agree:
  commit the prototype on its branch ("Prototype for #<number>"), push it (`git push -u origin factory/issue-<number>`), write the plan into a file, and run `npx software-factory card agree <number> --plan-file <file> --prototype factory/issue-<number>`.
  It writes the plan into the card, notes who agreed and when, and moves the card to ready for the builder, unless it leaves a decision to the owner: the question goes on the card, which waits in the backlog.
  Without a prototype, leave out `--prototype`.
  Then commit the run file with its agreed plan.
