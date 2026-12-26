# A card that is already a complete spec

A card handed off from Kobble is already a plan.
It is one text in three parts, **What it does**, **What people see** and **What happens behind the scenes**, the last ending with **The same, exact, for Bolt**: build by that part, and read the rest for what people will notice and why.
A point there marked **Left to Bolt to decide** is yours to decide: pick what another reasonable person would expect, and say what you picked on the card.
A card from before is written in the four steps (Product, UX/UI, Architecture and design, Testing) and works as before.
Do not coach the agreed steps again.
Check them against the code and the board for conflicts and for logic the spec leaves open (where content comes from, what makes it, when it doesn't fit), and name anything they cannot settle in one short list.
Lines marked _Proposed:_ were filled in at hand-off because nobody discussed them: take them as the plan, check them against the code, and change one only when the code shows it does not fit, saying what and why on the card.
One test sorts them, for you too when you propose a line: would another reasonable choice change what the person sees or gets? Those lines (at most three, the ones that matter most) are shown to the person with your pick, one line why and a few lines of what they will get,
and agreed with one press; code structure, naming, tests and internals stay proposed and are not asked.
A proposed line that passes the test and was never shown is not the builder's to decide: ask on the card.
The same holds for any other card that already says the request, the scope, the checks and what is out of scope.
Then agree it as it is: write the card's own text into the plan file and run `npx software-factory card agree <number> --plan-file <file>`.
The owner does not have to agree twice; their writing the spec, or moving the card to Ready, is the agreement.
A prototype is only made when the owner asks for one.
