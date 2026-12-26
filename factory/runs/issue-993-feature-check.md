# Feature check of card #993

<!-- prettier-ignore-start -->

## Prototypes and trial copies never reach the outside, and any situation is one command away

**What was built**
- Every prototype and trial copy that Kobble starts can reach only this computer. Anything else is refused with one sentence naming the service and the example to copy.
- A prototype gets only the settings it needs to run, never the owner's keys or sign-ins.
- The AI is made up by default, and can be switched to the real one for a single copy.
- The backend starter brings email with a made-up twin, a page showing what would have been sent, and `npm run situation -- <name>`.
- Build and Try it are told which situations a product has.
- The example company shows a made-up email and a "sold out" situation. The stand-in paragraph is gone from the kits' lessons.

**What the guard does not cover**
- Programs that are not Node (curl, a Python script, `claude` started directly), and UDP.
- What a page loads by itself in the browser (a map, a font). Refusing that through the prototype's frame is not simple.

**Fixed while checking**
`npm run situation` said "Loaded" when a page's server answered 200 to everything, although nothing had changed. It now counts only the backend's own answer.

**Noticed**
- The installed feature-check guide (`limited.md`) still points to the removed "kit's lessons" paragraph for the stand-in sign-in.
- With several backends, `npm run situation` loads only the first one that answers.
- The example company's Shop has no screens, so its "sold out" can only be seen in what the orders service answers.

## Proof

Not proven: promises 12, 13, 14, 15.

1. A prototype or trial copy sends nothing outside: whatever is built in, a call to another computer is refused, also from a library.
   - **Did:** Started a product from the starter as a closed copy with mail settings present, placed an order, then called an outside mail server with Nodemailer and api.stripe.com with fetch.
   - **Mocked:** A local stand-in mail server, PostgreSQL inside Node, and a made-up order route and page.
   - **Saw:** The order's email stayed in the copy: the stand-in mail server received only the real product's one. fetch said "Refused: a prototype or a trial copy reaches only this computer, not api.stripe.com:443; this service needs a made-up twin beside the real one, as in src/outside/email.ts." The Nodemailer send to smtp.example.com failed at name lookup.
   - **Verdict:** Proven
2. In a trial copy, what would have been sent is on one plain page that can be opened and read.
   - **Did:** Opened /api/outside in the closed copy, pressed Order on a check page, opened /api/outside again.
   - **Mocked:** The order button and shop page are made up; the email service and its page are the starter's.
   - **Saw:** First "Nothing yet.", then "Your order is placed. Email to mia@example.test. Hello Mia, we have your order."
     ![](issue-993-check-made-up-email.png)
   - **Verdict:** Proven
3. In the real product nothing changes: it still sends, and has no made-up page or situations.
   - **Did:** Started the same product without the factory's settings, placed an order, asked for /api/outside and ran npm run situation against it.
   - **Mocked:** The mail server is a local stand-in.
   - **Saw:** The stand-in mail server received the email (To: mia@example.test, Subject: Your order is placed). /api/outside answered 404 and the situation was "Not loaded: Address not found".
   - **Verdict:** Proven
4. Any made-up situation is one command away, replaces only the copy's data, and an unknown name lists the ones there are.
   - **Did:** Ran npm run situation for normal-day, a made-up name and "sold out" against the closed copy, and reloaded its page.
   - **Mocked:** PostgreSQL inside Node; a made-up products table and page.
   - **Saw:** The page showed "Oat milk: 5 left", then "Sold out". The unknown name answered "There are: normal-day, sold-out." The real product refused.
     ![](issue-993-check-normal-day.png)
     ![](issue-993-check-sold-out.png)
   - **Verdict:** Proven
5. Sold out can be seen on a product's page, after ordering and reading the made-up email.
   - **Did:** Ordered and read the email, loaded "sold out", reloaded the shop page. In the example company's orders service, placed an order, read /api/outside and loaded sold-out.
   - **Mocked:** The page is a small check page on the starter; the example company's Shop has no screens.
   - **Saw:** Both products on the page read "Sold out". The example company showed "To: mia@example.test, Subject: Your order o-102", and then every product with nothing in stock.
     ![](issue-993-check-sold-out.png)
   - **Verdict:** Proven
6. The owner's Try it on a starter product loads the named situation and switches the real AI on when asked.
   - **Did:** Ran Try it's own start and situation steps on a project made from the starter, once with "normal-day" and once with "sold-out, real AI".
   - **Mocked:** Making the card's copy was stood in by a prepared folder, and the steps were called from a script, not the button. The card changes neither.
   - **Saw:** Both reached "running". The page showed "5 left", then "Sold out", and only the second run created the copy's real-AI switch.
   - **Verdict:** Proven
7. Doodle's prototype of a shop with order emails makes the email up without being told to.
   - **Did:** Wrote to Doodle: "When an order is placed, the customer gets a confirmation email... make a prototype now", then opened the prototype's "The email" tab.
   - **Saw:** Doodle said "with nothing really sent". The tab shows "The customer's inbox. Made up: nothing is really sent. Your order o-102 is confirmed."
     ![](issue-993-check-doodle-email.png)
   - **Verdict:** Proven
8. Where the AI is what is being tried, Doodle uses the real one and says so.
   - **Did:** Asked Doodle for a talking garden coach to judge how good its answers are, then asked the coach about a rosemary with brown tips and sour soil.
   - **Saw:** Doodle said it was "connected to a real AI so you can judge its answers". The coach answered: "The sour smell points to root rot from soil that stays too wet... Stop watering now. Slide the plant out and look at the roots."
     ![](issue-993-check-doodle-coach.png)
   - **Verdict:** Proven
9. The AI is made up unless switched on for that one copy.
   - **Did:** In a closed copy without the switch, a program started the real claude with a short question. Ran the closed-copy tests.
   - **Saw:** claude was pointed at an address where nothing listens and gave no answer within 40 seconds. The test "the AI is made up unless the copy switches the real one on" passed.
   - **Verdict:** Proven
10. A prototype's settings hold none of the owner's keys or sign-ins.
   - **Did:** Read and ran packages/server/test/closed-copy.test.ts, and followed both places that start a prototype.
   - **Saw:** "a prototype gets what it needs, never the owner's keys or sign-ins" passed, and both places use that filtered set.
   - **Verdict:** Proven
11. Bolt and whoever tries get one line naming the situations, when the product has them.
   - **Did:** Gave Bolt a small card in the demo project (#916) asking it to quote the line, and read the card in Review.
   - **Saw:** "You can start with: everyday, first visit, monthly buyers, sold out."
     ![](issue-993-check-bolt-line.png)
   - **Verdict:** Proven
12. In the try-out, Bolt builds the confirmation-email card twice on the new starter and puts the email in the right place with a made-up twin.
   - **Verdict:** Not proven: The builder's try-out used other AI helpers, not Bolt, and this check did not build a new product to run Bolt in.
   - **Look at:** Where Bolt puts an email in a new product
   - **Try it:** In a new product made from the starter, give Bolt the card "Send the customer a confirmation email when an order is placed."
   - **Should see:** The email is built in the outside-services folder, and you can read the made-up email on the trial copy.
13. Loading a situation works on a real PostgreSQL server.
   - **Verdict:** Not proven: No PostgreSQL server is installed here and the builder was refused a throwaway container; only PostgreSQL inside Node was used.
   - **Look at:** Switching to sold out on a real database
   - **Try it:** In a product made from the starter, start its database and run npm run situation -- normal-day on a trial copy.
   - **Should see:** It says Loaded and the page shows that day's data.
14. An installed release of Kobble closes its copies too.
   - **Verdict:** Not proven: The full release build needs GitHub access that is not allowed here. The guard alone, compiled to JavaScript, did refuse a call.
   - **Look at:** A prototype in an installed Kobble
   - **Try it:** After the next release, upgrade a project and open a prototype.
   - **Should see:** The prototype starts, and anything going outside is refused with the one sentence.
15. Prototypes and trial copies are closed and still start on Windows and with a phone app (Expo).
   - **Verdict:** Not proven: There is no Windows computer or phone here, and no Expo start was tried in a closed copy.
   - **Look at:** A phone app's prototype, and Kobble on Windows
   - **Try it:** Open a prototype of a phone app, and one on a Windows computer.
   - **Should see:** Both start as before.

## Feature check limited

No PostgreSQL server, release build with GitHub access, Windows computer or phone here, and no new product to run the Bolt try-out in.

## Next step

Nothing made up got out, and Doodle made up the order email by itself while its coach used the real AI. Not seen: a real database server, an installed release, Windows, phone apps, and Bolt's own try-out. After the next release, open one prototype to see that it starts.

<!-- software-factory:check {"promises":[{"promise":"A prototype or trial copy sends nothing outside: whatever is built in, a call to another computer is refused, also from a library.","verdict":"proven","did":"Started a product from the starter as a closed copy with mail settings present, placed an order, then called an outside mail server with Nodemailer and api.stripe.com with fetch.","saw":"The order's email stayed in the copy: the stand-in mail server received only the real product's one. fetch said \"Refused: a prototype or a trial copy reaches only this computer, not api.stripe.com:443; this service needs a made-up twin beside the real one, as in src/outside/email.ts.\" The Nodemailer send to smtp.example.com failed at name lookup.","mocked":"A local stand-in mail server, PostgreSQL inside Node, and a made-up order route and page."},{"promise":"In a trial copy, what would have been sent is on one plain page that can be opened and read.","verdict":"proven","did":"Opened /api/outside in the closed copy, pressed Order on a check page, opened /api/outside again.","saw":"First \"Nothing yet.\", then \"Your order is placed. Email to mia@example.test. Hello Mia, we have your order.\"","mocked":"The order button and shop page are made up; the email service and its page are the starter's.","screenshots":["factory/runs/issue-993-check-made-up-email.png"]},{"promise":"In the real product nothing changes: it still sends, and has no made-up page or situations.","verdict":"proven","did":"Started the same product without the factory's settings, placed an order, asked for /api/outside and ran npm run situation against it.","saw":"The stand-in mail server received the email (To: mia@example.test, Subject: Your order is placed). /api/outside answered 404 and the situation was \"Not loaded: Address not found\".","mocked":"The mail server is a local stand-in."},{"promise":"Any made-up situation is one command away, replaces only the copy's data, and an unknown name lists the ones there are.","verdict":"proven","did":"Ran npm run situation for normal-day, a made-up name and \"sold out\" against the closed copy, and reloaded its page.","saw":"The page showed \"Oat milk: 5 left\", then \"Sold out\". The unknown name answered \"There are: normal-day, sold-out.\" The real product refused.","mocked":"PostgreSQL inside Node; a made-up products table and page.","screenshots":["factory/runs/issue-993-check-normal-day.png","factory/runs/issue-993-check-sold-out.png"]},{"promise":"Sold out can be seen on a product's page, after ordering and reading the made-up email.","verdict":"proven","did":"Ordered and read the email, loaded \"sold out\", reloaded the shop page. In the example company's orders service, placed an order, read /api/outside and loaded sold-out.","saw":"Both products on the page read \"Sold out\". The example company showed \"To: mia@example.test, Subject: Your order o-102\", and then every product with nothing in stock.","mocked":"The page is a small check page on the starter; the example company's Shop has no screens.","doubts":[6],"screenshots":["factory/runs/issue-993-check-sold-out.png"]},{"promise":"The owner's Try it on a starter product loads the named situation and switches the real AI on when asked.","verdict":"proven","did":"Ran Try it's own start and situation steps on a project made from the starter, once with \"normal-day\" and once with \"sold-out, real AI\".","saw":"Both reached \"running\". The page showed \"5 left\", then \"Sold out\", and only the second run created the copy's real-AI switch.","mocked":"Making the card's copy was stood in by a prepared folder, and the steps were called from a script, not the button. The card changes neither.","doubts":[2]},{"promise":"Doodle's prototype of a shop with order emails makes the email up without being told to.","verdict":"proven","did":"Wrote to Doodle: \"When an order is placed, the customer gets a confirmation email... make a prototype now\", then opened the prototype's \"The email\" tab.","saw":"Doodle said \"with nothing really sent\". The tab shows \"The customer's inbox. Made up: nothing is really sent. Your order o-102 is confirmed.\"","screenshots":["factory/runs/issue-993-check-doodle-email.png"]},{"promise":"Where the AI is what is being tried, Doodle uses the real one and says so.","verdict":"proven","did":"Asked Doodle for a talking garden coach to judge how good its answers are, then asked the coach about a rosemary with brown tips and sour soil.","saw":"Doodle said it was \"connected to a real AI so you can judge its answers\". The coach answered: \"The sour smell points to root rot from soil that stays too wet... Stop watering now. Slide the plant out and look at the roots.\"","screenshots":["factory/runs/issue-993-check-doodle-coach.png"]},{"promise":"The AI is made up unless switched on for that one copy.","verdict":"proven","did":"In a closed copy without the switch, a program started the real claude with a short question. Ran the closed-copy tests.","saw":"claude was pointed at an address where nothing listens and gave no answer within 40 seconds. The test \"the AI is made up unless the copy switches the real one on\" passed."},{"promise":"A prototype's settings hold none of the owner's keys or sign-ins.","verdict":"proven","did":"Read and ran packages/server/test/closed-copy.test.ts, and followed both places that start a prototype.","saw":"\"a prototype gets what it needs, never the owner's keys or sign-ins\" passed, and both places use that filtered set."},{"promise":"Bolt and whoever tries get one line naming the situations, when the product has them.","verdict":"proven","did":"Gave Bolt a small card in the demo project (#916) asking it to quote the line, and read the card in Review.","saw":"\"You can start with: everyday, first visit, monthly buyers, sold out.\"","doubts":[3],"screenshots":["factory/runs/issue-993-check-bolt-line.png"]},{"promise":"In the try-out, Bolt builds the confirmation-email card twice on the new starter and puts the email in the right place with a made-up twin.","verdict":"not-proven","why":"The builder's try-out used other AI helpers, not Bolt, and this check did not build a new product to run Bolt in.","doubts":[3],"look_at":"Where Bolt puts an email in a new product","try_it":"In a new product made from the starter, give Bolt the card \"Send the customer a confirmation email when an order is placed.\"","should_see":"The email is built in the outside-services folder, and you can read the made-up email on the trial copy."},{"promise":"Loading a situation works on a real PostgreSQL server.","verdict":"not-proven","why":"No PostgreSQL server is installed here and the builder was refused a throwaway container; only PostgreSQL inside Node was used.","doubts":[1],"look_at":"Switching to sold out on a real database","try_it":"In a product made from the starter, start its database and run npm run situation -- normal-day on a trial copy.","should_see":"It says Loaded and the page shows that day's data."},{"promise":"An installed release of Kobble closes its copies too.","verdict":"not-proven","why":"The full release build needs GitHub access that is not allowed here. The guard alone, compiled to JavaScript, did refuse a call.","doubts":[4],"look_at":"A prototype in an installed Kobble","try_it":"After the next release, upgrade a project and open a prototype.","should_see":"The prototype starts, and anything going outside is refused with the one sentence."},{"promise":"Prototypes and trial copies are closed and still start on Windows and with a phone app (Expo).","verdict":"not-proven","why":"There is no Windows computer or phone here, and no Expo start was tried in a closed copy.","doubts":[5],"look_at":"A phone app's prototype, and Kobble on Windows","try_it":"Open a prototype of a phone app, and one on a Windows computer.","should_see":"Both start as before."}],"limited":"No PostgreSQL server, release build with GitHub access, Windows computer or phone here, and no new product to run the Bolt try-out in.","next_step":{"answer":"safe","say":"Nothing made up got out, and Doodle made up the order email by itself while its coach used the real AI. Not seen: a real database server, an installed release, Windows, phone apps, and Bolt's own try-out. After the next release, open one prototype to see that it starts."},"try_it":{"open":"/explorations","set_up":"an exploration with the idea \"When an order is placed, the customer gets a confirmation email.\""}} -->

<!-- prettier-ignore-end -->
