# Feature check of card #764

<!-- prettier-ignore-start -->

A parked idea now keeps its title, and the card made from it is named after it. An agreed plan's own title still wins, and signals without a title are named as before. Seen in the app with the real AI; the check changed no code.

To try it: ask Doodle to park an idea with a short title and a longer text, then ask Sprocket to send that signal to the builder.

In the demo project the check made three parked ideas (S-0012 to S-0014) and four cards (#913 to #916). The builder stayed off.

Noticed (there before this card, not changed):
- A signal without a title whose first line has no full stop gets a card name that runs into the next line.
- In the development copy, Fix asks Bolt for a plan twice, so the plan on screen can be swapped for a second one a few seconds after it appears.
- From the builder's run: a made-up idea typed to Sprocket was sent to the public board as #924, which you may want to close.

## Proof

It works as intended: all 3 promises proven.

1. An idea parked with a short title becomes a card with that title and the full text when sent to the builder.
   - **Did:** In exploration X-1 asked Doodle to park "Gift wrapping" with a longer, different text, asked Sprocket to send signal S-0012 to the builder, then read the board again and opened the card.
   - **Saw:** Card #914 in To do is named "Gift wrapping" and holds the whole text: "Shoppers buying presents want the shop to wrap the order and leave the price off the slip. It would matter most in December."
     ![](issue-764-check-todo.png)
     ![](issue-764-check-card-914.png)
   - **Verdict:** Proven
2. If you agree a plan with its own title in Fix, that title still wins.
   - **Did:** Parked "Opening hours", opened its signal, pressed Fix, waited for Bolt's plan and pressed "Looks right, make the card".
   - **Saw:** The plan said "The card: Show when the shop answers the phone", and card #915 in To do has that name, not "Opening hours".
     ![](issue-764-check-fix-plan.png)
     ![](issue-764-check-board-titles.png)
   - **Verdict:** Proven
3. Signals without a title, ideas parked earlier among them, are named on their card as before.
   - **Did:** Asked Sprocket to send the demo's untitled idea S-0010 to the builder and read the board.
   - **Saw:** Card #916 is named from the signal's words: "A dark look for the shop Some customers shop late; a dark look is easier on…". The part of the code that builds this name is unchanged.
     ![](issue-764-check-board-titles.png)
   - **Verdict:** Proven

## Next step

A parked idea's card now keeps its title. All three points were seen working in the app.

<!-- software-factory:check {"promises":[{"promise":"An idea parked with a short title becomes a card with that title and the full text when sent to the builder.","verdict":"proven","did":"In exploration X-1 asked Doodle to park \"Gift wrapping\" with a longer, different text, asked Sprocket to send signal S-0012 to the builder, then read the board again and opened the card.","saw":"Card #914 in To do is named \"Gift wrapping\" and holds the whole text: \"Shoppers buying presents want the shop to wrap the order and leave the price off the slip. It would matter most in December.\"","screenshots":["factory/runs/issue-764-check-todo.png","factory/runs/issue-764-check-card-914.png"]},{"promise":"If you agree a plan with its own title in Fix, that title still wins.","verdict":"proven","did":"Parked \"Opening hours\", opened its signal, pressed Fix, waited for Bolt's plan and pressed \"Looks right, make the card\".","saw":"The plan said \"The card: Show when the shop answers the phone\", and card #915 in To do has that name, not \"Opening hours\".","screenshots":["factory/runs/issue-764-check-fix-plan.png","factory/runs/issue-764-check-board-titles.png"]},{"promise":"Signals without a title, ideas parked earlier among them, are named on their card as before.","verdict":"proven","did":"Asked Sprocket to send the demo's untitled idea S-0010 to the builder and read the board.","saw":"Card #916 is named from the signal's words: \"A dark look for the shop Some customers shop late; a dark look is easier on…\". The part of the code that builds this name is unchanged.","screenshots":["factory/runs/issue-764-check-board-titles.png"]}],"next_step":{"answer":"ready","say":"A parked idea's card now keeps its title. All three points were seen working in the app."},"try_it":{"open":"/explorations","set_up":"an exploration with the idea \"Offer gift wrapping\"."}} -->

<!-- prettier-ignore-end -->
