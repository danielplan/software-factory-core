# A card that a newer decision has overtaken now waits for you

Before a card goes to To do, Kobble compares it with what was written down on main since the card's text was written. If a newer decision says otherwise, the card waits in Backlog, in **Your turn**, and you pick what happens.

![The tile in Your turn](issue-909-tile.png)

![The question, which names the decision](issue-909-window.png)

Tried in the demo project with the real AI, on the built page. I wrote made-up decisions on the demo's main after making the cards.

- [x] A card that asks for something since decided otherwise waits in Your turn and names the decision

  Held: gift wrapping and a newsletter box (agreed with `card agree`), and a dark look (built from Signals). The log says why.

- [x] A card no newer decision touches goes to To do as before

  "Opening hours of pick-up points" went straight through, although a decision had been written since.

- [x] Both ready answers send the card to To do

  I pressed **Build it as written** on the gift card and **Change it to match** on the newsletter card.

- [x] The answers read well on a phone in Italian and German

  The question itself is written in the project's language, here English.

  ![German on a phone](issue-909-phone-de.png)

  ![Italian on a phone](issue-909-phone-it.png)

- [~] The Signals page still says "Bolt has it now" for a card that was held

  The card does show in **Your turn**, so nothing is lost. But the Signals page doesn't tell you it is waiting for your answer. Seen after **Let Bolt build it**; **Take back** took the question out of Your turn.

  ![The Signals page after a held card](issue-909-signals.png)

- [~] Sprocket says a held card needs an answer, not that it is in To do

  It used to be able to say "is in To do" for a held card. I corrected that and covered it with a test, but did not see it in Sprocket's chat.

- [~] Asking Sprocket to send something to Bolt is checked

  Not always. When I asked, Sprocket moved the existing card to To do itself, which counts as a move by hand, so the check did not run. Sprocket did notice the newer decision, told me, and offered to move it back.

- [~] Exploration hand-offs, and signals added to a waiting card, are checked too

  They use the same check. I did not try them with the real AI; tests with a pretend AI cover the check.

**What I corrected while trying**

- The AI's question could ask "Should this card be dropped?", which neither answer replies to. It now asks whether to change the card or build it as written.
- The German and Italian answers said "To do" where the board says "Zu erledigen" and "Da fare".
- Sprocket's message for a held card (above).

**Worth knowing**

- "When the card's text was written" is the day the card was made. For an exploration it is the day it began, and for new Signals cards the first signal's date.
- A company has nothing to do.

<!-- software-factory:try-it %7B%22open%22%3A%22%2Facme%2Ffactory%22%2C%22setUp%22%3A%22%22%7D -->
