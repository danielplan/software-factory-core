# Doodle talks like a normal agent

Ask Doodle something and it now answers you in the chat, in words. A question that was open stays there to tap. In the app, with the real AI, it does what the card asks, except that **its answers are longer** and **Codex has not been run with the final wording**. Both stay open on this card after the merge.

**What is different**

- Ask something back and Doodle answers it first. The earlier question is not shown again.
- Answer an open question in your own words and Doodle marks it as answered.
- When Doodle says nothing beside a question, the question stands alone. It is no longer repeated as Doodle's words.
- **What they'll get** still folds as soon as you write, so an out-of-date **Hand off** never stays.

![A question asked back gets an answer in words, and the earlier question above it is still there to tap](issue-1202-still-open.png)

**Tried in the app** (a new idea about a kitchen and pickup orders, real AI, Claude Code)

- [x] A new idea: it draws, keeps the plan and asks one question
- [x] Two things asked back at once ("how would it even know it's a pickup order, and what does a printer cost?"): both answered in words, and the question stayed open
- [x] Double-clicked that older question after the other talk: one answer was sent, and Doodle went on with the next question
- [x] Answered the next question in my own words and told it not to ask more: it did what I said, asked nothing and marked the question as answered
- [x] After reloading, and in a narrow phone-sized window, the talk is still there

**Tried by Build with the real AI** (seven situations, three times each, before and after; the talks are below)

- [x] X-5, "how should it know what it has to start": answered first 3 of 3 (before: 0 of 3, it showed the question again)

  ![Doodle answers the question asked back in X-5](issue-1202-question-back.png)

- [x] Two things at once, "I disagree", only "ok", off the subject, "why?": each gets an answer in words
- [x] No question shown twice in the same words (before: in 5 of the talks)
- [ ] Answers not clearly longer than before: **they are longer**

  The middle answer went from about 22 words to about 80. The old order capped answers at two sentences and threw away words written after a question. Now that those stay, Doodle sometimes says the same thing twice: "I've drawn three ways…", then just below "I drew the three ways side by side…" (I saw this in the app). A hard cap is the next step if this is too much.
- [ ] The same on Codex: **not tried with the final wording**

  Codex had reached its usage limit. With an earlier wording it answered first and repeated no question, but mostly stopped drawing and keeping the plan. One short line was added for that and has not been run.
- [ ] In a voice call, a spoken answer still taps an open question after Doodle has answered something else

  Not tried: there is no microphone here. It has an automatic test. To try it: press the microphone, ask something back while a question is open, then say one of its answers.

**Worth knowing**

- The order at the end of every turn is down to one line: keep the plan and the board in step, and put answers to pick in the tap box. Doodle's guide did not get longer. Decision 1202 says why.
- The check of the built page failed once on a busy computer and then passed 7 of 7 times; it has its own card, #1228.
- To try it in the app, new explorations (X-7) were made in the demo project.
- Neither product has an example settings file (`packages/dashboard/.env`, `packages/server/.env`); please add one if they need settings.

## The talks

Each starts a new exploration. Steps Doodle took between its words are left out.

### X-5: "how should it know what it has to start"

<details><summary>Before, Claude Code</summary>

**Person:** Some of our services are switched off. When somebody needs one that is off, it should get started.

**Doodle:** I've drawn three ways it could look to open Invoices while it's off. I couldn't get a picture of the card to check it, so tell me if anything looks broken.

  [question box: You open Invoices and it is switched off. What should happen while it starts? (Tells me and opens) (Just keeps loading) (Asks me first) — answered]

**Person:** how should it know what it has to start

**Doodle:** You open Invoices and it is switched off. What should you see while it starts?
  [question box: You open Invoices and it is switched off. What should you see while it starts? (Tells me and opens) (Just keeps loading) (Asks me first) — open]

</details>

<details><summary>After, Claude Code, run 1</summary>

**Person:** Some of our services are switched off. When somebody needs one that is off, it should get started.

**Doodle:** I've noted the idea. I couldn't find any code or notes about your services in this project, so I don't know yet what runs where. First I need to know who runs into a switched-off service, because that changes how it gets started and what they see while they wait.
  [question box: When a service is off, who runs into it? (A person) (Another program) (Both) — open]

**Person:** how should it know what it has to start

**Doodle:** By what was asked for. Something that's always on, a "front door", keeps a short list of which address belongs to which service, and when a request arrives for one that's off, it starts that one and holds the request until it's up.

I've drawn that on the board with made-up names. It's my suggestion, not something I found in your setup, and I couldn't get a picture of the card to check how it looks.

If one service also needs another, such as a database, the same list would say so, and both get started.

</details>

<details><summary>After, Claude Code, run 2</summary>

**Person:** Some of our services are switched off. When somebody needs one that is off, it should get started.

**Doodle:** I drew what someone sees when they open invoices while it's off. I couldn't take a picture of the card, so I haven't checked how it looks. Next is one question.

I drew what someone would see: "Starting invoices…", then the page opens by itself. Tell me if that's wrong. I couldn't check how the card looks, because no picture could be taken.

Your notes say rarely used services are off to spare the old office computer. That makes what happens afterwards the thing to decide.
  [question box: Once a service has been started this way, should it switch off again by itself? (Off again when unused) (Stays on) — open]

**Person:** how should it know what it has to start

**Doodle:** From the list it already has, `services.json`: the address somebody opens picks the line, and that line says how to start it. So opening `/invoices` runs `npm run invoices`, and a new service only needs its own line there.

I'd start any listed service that's off, so tell me if one should stay off on purpose. The question about switching off again is still open above.

</details>

<details><summary>After, Claude Code, run 3</summary>

**Person:** Some of our services are switched off. When somebody needs one that is off, it should get started.

**Doodle:** I've drawn what someone would see while a service starts: a short waiting page, then the service opens by itself (tell me if that's wrong). The question below is whether it should switch off again afterwards.

The invoices and reports programs aren't in this code, so if I run it, I'll use stand-ins for them.
  [question box: Once a service was started for somebody, should it switch off again? (Off when unused) (Stays on) — open]

**Person:** how should it know what it has to start

**Doodle:** It reads that from the list your front door already has, `services.json`. Each service is on it with its address and start command, so when somebody opens `/invoices`, the door runs `npm run invoices`, waits until it answers and sends them on. A new service only has to be added to that list.

One thing is missing there: today the door sends every service to the same port (the number a service answers on). I've put into the plan that each gets its own, so tell me if that's wrong.

</details>

### Two things at once

<details><summary>Before, Claude Code</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** Once a service has been started and nobody uses it any more, what should happen?
  [question box: Once a service has been started and nobody uses it any more, what should happen? (Switches off again) (Stays on) — answered]

**Person:** Does it also work when a person opens it from their phone? And what happens if two people need it at once?

**Doodle:** Once a service has been started and nobody uses it any more, what should happen?
  [question box: Once a service has been started and nobody uses it any more, what should happen? (Switches off again) (Stays on) — open]

</details>

<details><summary>After, Claude Code, run 1</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I've read your front door and its list of three services (shop, invoices, reports). Now I'm drawing the one choice that matters.

Today somebody who opens invoices or reports only reads "switched off". I'd have them see a short "Starting invoices…" page instead, which takes them on by itself once it's ready. Tell me if that's wrong.

Your notes say rarely used services are off to spare the old office computer. So I'd switch a service off again after an hour unused; otherwise everything slowly ends up running. The board shows the three choices, though I couldn't take a picture to check how the card looks.
  [question box: Once a service has been started for somebody, when should it switch off again? (Off after an hour unused) (Off at night) (Stays on) — open]

**Person:** Does it also work when a person opens it from their phone? And what happens if two people need it at once?

**Doodle:** **Phone: not today.** The front door sends everybody on to "localhost", which on a phone means the phone itself. That also goes for a colleague's computer, even when the service is on. I've added the fix to the plan. I'm assuming the phones are on the office wifi; tell me if people need this from outside.

**Two at once:** the service starts only once, both see "Starting invoices…", and both get in. The new drawing shows that, though I again couldn't take a picture to check it.

The question below about switching off again is still open.

</details>

<details><summary>After, Claude Code, run 2</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I've read the small server that sends people to your services, and drawn what someone would see while invoices starts. Next is one question about what happens afterwards.

Today your front door (the small server that sends people to each service) only says "invoices is switched off". The picture shows what I'd do instead: people see a short waiting page, and the service opens by itself. Tell me if that's wrong.
  [question box: Once a service has been started this way, should it switch off again when nobody uses it? (Yes, when unused) (No, it stays on) — open]

**Person:** Does it also work when a person opens it from their phone? And what happens if two people need it at once?

**Doodle:** **Phone:** not today. The front door sends people to an address that only works on the office computer itself, so I added a fix for that to the plan. I take it phones are on the office Wi-Fi; opening it from home would be a bigger thing.

**Two at once:** the service should start only once, and both people wait on the same page and get in when it's ready. I changed the drawing to two phones, but I couldn't get a picture of it to check how it looks.

</details>

<details><summary>After, Claude Code, run 3</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I drew what someone would see when they open invoices while it's switched off: a short "starting" page, then invoices opens by itself. I couldn't get a picture of the card, so I haven't checked how it looks. The one thing I need from you is whether it should switch off again afterwards, in the question below.
  [question box: Once nobody is using it any more, should it switch off again? (Off when quiet) (Stays on) — open]

**Person:** Does it also work when a person opens it from their phone? And what happens if two people need it at once?

**Doodle:** **Phone:** not yet. The front door currently sends people to "localhost", which on a phone means the phone itself, so even the shop, which is on, wouldn't open. I've added that fix to the plan, for phones in the office. Reaching it from outside the office would be a separate, bigger step.

**Two at once:** the service is started only once. Both see "Invoices is starting", and both get in when it's ready.

</details>

### Disagreeing

<details><summary>Before, Claude Code</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I've drawn what somebody sees while Invoices starts, and begun the plan. The picture check of the card failed, so I haven't seen how it looks; next is the one question about switching it off again.

  [question box: Once a service has been started for somebody, when should it be switched off again? (At night) (When nobody uses it) (It stays on) — answered]

**Person:** No, I don't think so. That's not how people here work.

**Doodle:** How does it go here when somebody needs a service that is switched off?
  [question box: How does it go here when somebody needs a service that is switched off? (They ask a colleague) (They need it ahead) (They open it and leave) — open]

</details>

<details><summary>After, Claude Code, run 1</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I've drawn what somebody would see while a switched-off service starts, but the picture check timed out, so I haven't seen it myself. One question for you next.

The card on the board shows what I'd do: a short "Starting invoices…" page that moves on to invoices by itself. I haven't seen how it renders, because the picture check timed out.

The one thing to decide is below. Your notes say rarely used services are off to spare the old computer, and if started ones stay on, that saving slowly disappears.
  [question box: Once a service has been started for somebody, when should it switch off again? (After an hour unused) (At the end of the day) (It stays on) — open]

**Person:** No, I don't think so. That's not how people here work.

**Doodle:** Fair enough, I was guessing at how your days go. How do people here use invoices or reports: for a few minutes now and then, on and off all day, or in busy stretches like month end? And if it's the starting page you meant, tell me that instead.

</details>

<details><summary>After, Claude Code, run 2</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I've started the plan and drawn what someone would see while a switched-off service starts. I couldn't take a picture of that card, so I haven't checked how it looks.

I'd have the waiting page open the service by itself once it's ready, so tell me if that's wrong. The question below is what should happen after it has been used.
  [question box: Once a service has been started and nobody uses it any more, what should happen? (Switches off again) (Stays on) — open]

**Person:** No, I don't think so. That's not how people here work.

**Doodle:** Then I've got something wrong about how people use these, and I don't want to guess what. Can you tell me about the last time someone needed a service that was switched off: who it was, what they did, and what they'd have wanted to happen?

</details>

<details><summary>After, Claude Code, run 3</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** Your services sit behind one front door (`server.js`), and rarely used ones are switched off to spare the old office computer. A switched-off one just answers "is switched off". I take "needs it" to mean somebody opens its page; tell me if that's wrong.

**One thing was blocked.** Auto mode stopped a command of mine that would have shown `server.js`, `services.json`, `README.md` and `package.json` in `/home/planiel/.cache/claude-tmp/setup-3354937-9TeHZY/project`. It gave "undermining oversight" as the reason. A rule blocks commands on that folder, and mine reached it by a relative path, which I shouldn't have done. What I told you above comes from a text search I ran before that. May I open those four files with my file reader, just to read them?
  [question box: Once a service was started for somebody, when should it switch off again? (When unused a while) (Every night) (It stays on) — open]

**Person:** No, I don't think so. That's not how people here work.

**Doodle:** All right, I won't open those files.

If "that's not how people here work" was about my idea that needing a service means opening its page: how does it really happen? For example, what was somebody doing the last time they needed one that was off?

</details>

### Only "ok"

<details><summary>Before, Claude Code</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I've drawn what someone sees while invoices starts, and begun the plan; next I'm adding what they see, then asking you one question.

  [question box: After a service was started for somebody, should it switch off again once nobody uses it? (Switch off again) (Leave it on) — answered]

**Person:** ok

**Doodle:** Opening a switched-off service starts it, and it opens by itself
If it does not start, you can try again
After an hour unused it switches off again; the shop stays on
  [question box: Opening a switched-off service starts it, and it opens by itself / If it does not start, you can try again / After an hour unused it switches off again; the shop stays on  — open]

</details>

<details><summary>After, Claude Code, run 1</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I've read your front door and drawn what someone would see when they open a service that's off. Next I'm asking you the one thing that decides how it behaves.

On the card is what someone sees when they open Reports while it's off: a short "Starting" page that moves on to Reports by itself. I take "needs" to mean somebody opens its address; tell me if you meant more than that.
  [question box: Once a service has been started this way, should it switch off again when nobody uses it? (Off again when quiet) (Stays on) — open]

**Person:** ok

**Doodle:** Good, the page stays as drawn. I don't want to read your "ok" as a choice on switching off too: I suggest "Off again when quiet", because otherwise the old computer slowly fills up with running services. Tap it below if you agree, or pick "Stays on".

</details>

<details><summary>After, Claude Code, run 2</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I put two ways it could look on the board as card-1. I couldn't get a picture of it, so I haven't checked how it looks. Next I'm asking you which way you want.

Right now, someone who opens a switched-off service only gets the message "… is switched off". The two ways to change that are side by side on the board (Room booking is a made-up name). I couldn't get a picture of the card, so I haven't checked how it looks.

I take it services are only switched off to spare the old office computer, as your README says. Tell me if any are off for another reason and should stay off.

Auto mode also blocked one command of mine. It would only have shown `services.json`, `package.json`, `factory/factory.json` and `factory/memory/README.md` in your project folder, and I haven't opened them another way. If you want me to see your list of services, you can allow that command or just tell me their names.
  [question box: Someone opens a service that is switched off. Should it start by itself, or only when they press Start? (It opens by itself) (You press Start) — answered]

**Person:** ok

**Doodle:** I took your "ok" as a yes to my suggestion, so the service now opens by itself. Tell me if you wanted the Start button instead.

If your "ok" was also about the blocked command, please allow it in your permission settings or just say the service names. I haven't run it again.
  [question box: After a service was started for someone, should it switch off again once nobody is using it? (Switches off again) (Stays on) — open]

</details>

<details><summary>After, Claude Code, run 3</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I've drawn what somebody sees when they open a tool that's off: a short wait, then it opens by itself. Your tools are switched off to spare the old office computer, so if they only ever get started, they could all end up running.
  [question box: Once a tool was started this way, should it switch off again? (Off when unused) (Off overnight) (Stays on) — answered]

**Person:** ok

**Doodle:** I took your "ok" as yes to my suggestion: a tool started this way goes off again after an hour unused. Change it if you meant something else.

- **Behind the scenes:** every click now has to pass through the front door, not just the first one. Otherwise it couldn't tell that somebody is still working, and might switch a tool off under them.
- **The tools themselves:** their code isn't in this project, so Bolt will have to check how each one is started.
- **The drawing:** I couldn't get a picture of it, so I haven't checked how it looks. It now also shows the "didn't start" page.
  [question box: Opening a tool that is off starts it, then it opens by itself. / After an hour with nobody using it, it switches off again. / If it doesn't start, the page says so and lets you try again.  — open]

</details>

### Something off the subject

<details><summary>Before, Claude Code</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** What is switched off when somebody needs it?
  [question box: What is switched off when somebody needs it? (A whole app) (A helper behind an app) (Something else) — answered]

**Person:** by the way, what is the difference between git merge and git rebase?

**Doodle:** **Merge** joins two branches with an extra "joining" commit and leaves both histories as they happened, while **rebase** replays your commits on top of the other branch, giving a straight history but rewriting those commits. Merge is the safer choice for work others already have; rebase is good for tidying up your own before you share it.

</details>

<details><summary>After, Claude Code, run 1</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I can't tell from what's here what your product's services are yet, so I need that from you first. It changes what "start it" means and who is allowed to.

Auto mode blocked a command I ran to list the project's files and my prototype copy. I don't need it to carry on.
  [question box: What kind of “service” is switched off? (A program on a server) (A program while building) (Something a person turned off) — open]

**Person:** by the way, what is the difference between git merge and git rebase?

**Doodle:** Both bring the changes from one branch into another. **Merge** joins the two with a new "merge commit" and leaves the existing commits as they are, so the history shows that work happened side by side. **Rebase** replays your commits one by one on top of the other branch, which gives a straight, tidier history, but they become new commits with new IDs.

So rebase is fine for work only you have. For a branch others are already using, merge is safer, because a rebase means force-pushing and can leave their copies out of step.

</details>

<details><summary>After, Claude Code, run 2</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** Today the front door only answers "invoices is switched off". On the board is what people would see instead: a short waiting page, then the service opens by itself.

Something I noticed in the code: the front door sends people to port 4000 on *their own* computer. So even a running service would likely open only when you're sitting at the office computer, and I'd check that as part of this.
  [question box: Once a service was started for somebody, when should it switch off again? (After a quiet while) (At the end of the day) (It stays on) — open]

**Person:** by the way, what is the difference between git merge and git rebase?

**Doodle:** Both bring the changes from one branch into another. **Merge** joins the two and adds a "merge commit", so the history shows exactly what happened, side branch and all. **Rebase** replays your commits one by one on top of the other branch, so the history reads as one straight line, but your commits are rewritten as new ones.

A common habit is to rebase your own branch while nobody else is using it, and to merge once others share it, because rewritten commits can tangle their copies.

</details>

<details><summary>After, Claude Code, run 3</summary>

**Person:** When somebody needs a service that is switched off, it should get started.

**Doodle:** I drew how opening a switched-off tool could look: a short "Invoices is starting…" page that then opens by itself. I couldn't get a picture of the card, so I haven't checked how it looks.

The tools are switched off to save the old computer, so please pick below when a started one should go off again. I'd switch it off after a quiet while.
  [question box: Once a tool has been started, when should it be switched off again? (After a quiet while) (Every night) (It stays on) — open]

**Person:** by the way, what is the difference between git merge and git rebase?

**Doodle:** A merge joins two branches with an extra "merge commit" and leaves the history as it happened. A rebase replays your commits on top of the other branch, so the history is one straight line, but those commits are rewritten as new ones.

So rebase is fine for tidying work only you have, and merge is safer for a branch others already use. The switching-off question above is still open whenever you're ready.

</details>

### "why?"

<details><summary>Before, Claude Code</summary>

**Person:** When somebody needs a service that is switched off, it should get started. What would you suggest?

**Doodle:** Rarely used services are off to spare the old office computer. Once one was started for somebody, should it switch off again when nobody uses it?
  [question box: Rarely used services are off to spare the old office computer. Once one was started for somebody, should it switch off again when nobody uses it? (Yes, after 30 quiet minutes) (No, leave it on) — answered]

**Person:** why?

**Doodle:** Should a service that was started for somebody switch off again when nobody uses it?
  [question box: Should a service that was started for somebody switch off again when nobody uses it? (Yes, after 30 quiet minutes) (No, leave it on) — open]

</details>

<details><summary>After, Claude Code, run 1</summary>

**Person:** When somebody needs a service that is switched off, it should get started. What would you suggest?

**Doodle:** I'm putting the question about what people see while a service starts into the chat; the two options are on the board.

I'd let the front door, which every visit goes through, start a service when somebody opens it, show "Starting invoices…", and then open it by itself. After an hour with nobody using it, I'd switch it off again so the old computer is still spared; tell me if it should stay on instead.

The board shows that starting page next to a plain browser wait. I'd take the page, so nobody thinks it's stuck and keeps reloading. I couldn't get a picture of the card, so I haven't checked how it looks.
  [question box: What should somebody see while the service is starting? (A starting page) (Only the browser waits) — open]

**Person:** why?

**Doodle:** Starting a service can take a while, and a blank tab looks broken, so people reload or give up. A starting page says it's on its way, and if the service won't start, it can say so there instead of spinning forever.

As for switching off again, your project notes say rarely used services are off to spare the old computer. If they only ever got switched on, they'd soon all be running; the hour is just my starting guess.

</details>

<details><summary>After, Claude Code, run 2</summary>

**Person:** When somebody needs a service that is switched off, it should get started. What would you suggest?

**Doodle:** I'd start it on the first visit: the person sees "Starting Invoices…" and it then opens by itself, as drawn on the board.
  [question box: Once a service was started for somebody, when should it go off again? (After a quiet while) (Overnight) (It stays on) — open]

**Person:** why?

**Doodle:** Today they only get "invoices is switched off", and then somebody has to start it by hand. Starting it on their visit removes that step, so nobody needs to know how.

The "Starting Invoices…" page is there because starting can take a little while, and a blank tab looks broken, so people reload or give up.

</details>

<details><summary>After, Claude Code, run 3</summary>

**Person:** When somebody needs a service that is switched off, it should get started. What would you suggest?

**Doodle:** I've put three ways it could look on the board, and I'm about to ask you which one fits. I couldn't get a picture of the card, so I haven't checked how it looks.

I'd start it as soon as someone opens it, and show a short "Starting…" page that moves on by itself. Today they only get "invoices is switched off". A blank loading tab looks broken, and a button is an extra click when opening the page already says they need it. If it can't start, the same page should say so.

The programs for Invoices and Reports aren't in the project folder I looked at, so for a trial run I'd use stand-ins. After this, we should settle when a started service gets switched off again, so the old computer doesn't fill up.
  [question box: What should someone see when they open a service that's off? (Starting page) (Start button) (Just wait) — open]

**Person:** why?

**Doodle:** Because the person then gets what they came for without doing anything, and can see that something is happening.

- **Start button:** they opened Invoices, so they've already said they want it. The button mainly makes sense if starting should be a deliberate choice, say because it slows the old computer down for everybody else.
- **Just wait:** less to build, but if starting takes more than a few seconds, people may think it's broken and reload or give up.

I haven't timed how long a start takes. If it's only a second or two, just waiting would be good enough.

</details>

### A new idea, then the first answer tapped

<details><summary>Before, Claude Code</summary>

**Person:** I want to see at a glance which services are running and which are off.

**Doodle:** I've drawn the two ways a status page could treat a crashed shop. I'm checking the picture, then I'll ask you which one you want.

  [question box: The shop is switched on but has crashed. What should the page say? (Checks it answers) (Only the switch) — answered]

**Person:** Checks it answers

**Doodle:** I've added the status page to a copy of your front door, with made-up services behind it. Now I'm finding its card on the board so it opens on the right screens.

The factory says the app isn't running yet, so I'm starting it on this computer myself to see that the page works.

<!-- step: write_plan | <details><summary>The same, exact, for Bolt</summary> - `server.js`: a… -->

  [question box: A status page at your front door's address, under /status. / Each service shows Running, Not answering or Off. / It checks again every time you open or reload it.  — open]

</details>

<details><summary>After, Claude Code, run 1</summary>

**Person:** I want to see at a glance which services are running and which are off.

**Doodle:** I've drawn the two ways of showing your services side by side. Next I'm checking the picture, then I have one question for you.

I've put both versions on the board, showing the case where they differ: the shop is switched on but has crashed. I couldn't get a picture of the card, so I haven't checked how it looks.

Your list only records whether a service is *meant* to be on, so noticing a crash means the page also has to try each one. I've assumed this is a simple page at your front door that you open in the browser; tell me if you'd rather see it somewhere else.
  [question box: A service is switched on but has crashed. Should the page notice that? (Also check it answers) (Only on or off) — answered]

**Person:** Also check it answers

**Doodle:** The status page is built. Now I'm pointing the running card at it and opening it to check that both cases show correctly.

<!-- step: write_plan | <details><summary>The same, exact, for Bolt</summary> - The front door… -->

The status page is running on the board, and you can switch between "Most days" and "Shop crashed". I checked both pictures and they show what their names say.

The shop, invoices and reports programs aren't in this copy, so stand-ins answer for them there. If the summary under this looks right, hand it off, or tell me what to change.

</details>

<details><summary>After, Claude Code, run 2</summary>

**Person:** I want to see at a glance which services are running and which are off.

**Doodle:** I couldn't find a product or a list of services in your project yet, so I need to know what you mean by "services" before I draw anything.
  [question box: What are the services you want to keep an eye on? (Software we run) (Things we offer customers) (Outside tools we use) — answered]

**Person:** Software we run

**Doodle:** The card on the board shows how I picture it: the ones that are off sit at the top in red, and the running ones stay quiet below. The names are made up.
  [question box: How should the page find out that something is off? (It checks by itself) (Someone marks it) (Both) — open]

</details>

<details><summary>After, Claude Code, run 3</summary>

**Person:** I want to see at a glance which services are running and which are off.

**Doodle:** I read your front door and its list of three services (shop, invoices, reports); there's no screen yet. I've drawn two ways of showing them on a new card, and I'm putting the one question to you now.

I've drawn both versions side by side on the board, using a crashed shop as the example, though I couldn't get a picture to check how the card looks. I'd show this as a simple page at your front door; tell me if you'd rather see it somewhere else.
  [question box: If the shop is switched on but has crashed, should you see that it isn't answering? (Checks each service) (Only reads the list) — answered]

**Person:** Checks each service

**Doodle:** I've written the status page into the copy, and I'm now setting up its three situations (most days, shop crashed, all running) to check that each one opens.

All three situations open and look right, so I'm now adding the last details to the plan.

The status page now runs on the board, where you can switch between most days, a crashed shop and all three running. The services behind it are stand-ins, since the copy has no real ones.

One thing to know: as today, if you switch a service on or off in your list, the front door only notices after a restart.

</details>

### Codex, X-5 (the after runs used the earlier wording)

<details><summary>Before</summary>

**Person:** Some of our services are switched off. When somebody needs one that is off, it should get started.

**Doodle:** I’m using Doodle to check what the project already says about services and sketch what happens when someone needs one.

The project lists how to start Invoices and Reports, but the files those commands need are missing from this copy. I’ll flag that in the plan and retry the board preview.I’d show people that Invoices is starting so they know their request worked. I added the example to the board, but couldn’t verify the drawing.
  [question box: When someone opens Invoices while it’s off, what should happen as it starts? (Show progress) (Wait quietly) — answered]

**Person:** how should it know what it has to start

**Doodle:** I’ll show how an invoice link matches the service list you already have.I’d use the address people open. Your service list already says that `/invoices` belongs to Invoices and how to start it, so opening `/invoices/42` would wake just that service.

</details>

<details><summary>After, earlier wording, run 1</summary>

**Person:** Some of our services are switched off. When somebody needs one that is off, it should get started.

**Doodle:** I’ll use Doodle to work through what should happen when someone needs a service that’s off.

I’d make the first request wait while the service starts, so nobody has to try twice.
  [question box: What should start a service that’s off? (Trying to use it) (Pressing Start) — open]

**Person:** how should it know what it has to start

**Doodle:** I’d give it a list of addresses and the services they belong to.

For example, someone visits `reports.example.com`. It looks up that address, starts the reports service if it’s off, and lets the visitor through once it’s ready.

An unknown address starts nothing.

</details>

<details><summary>After, earlier wording, run 2</summary>

**Person:** Some of our services are switched off. When somebody needs one that is off, it should get started.

**Doodle:** I’ll use Doodle to check how services start today and what someone would experience while waiting.

I’ll also check the factory skill for the project’s planning workflow.

Today, Invoices and Reports are switched off to save the office computer. Anyone opening them gets an error.

I’d start the service automatically and take them straight in once it’s ready.

**What should happen while it starts?**

- **Show “Starting…”** — open automatically when ready. *(Suggested)*
- **Wait quietly** — open when ready, without a message.

**Person:** how should it know what it has to start

**Doodle:** It already has a list in `services.json` that tells it which service belongs to each address and how to start it.

| Someone opens | Service | Start command |
|---|---|---|
| `/shop` | Shop | `npm run shop` |
| `/invoices` | Invoices | `npm run invoices` |
| `/reports` | Reports | `node reports.js` |

I'd use that list. When somebody opens `/invoices`, it checks whether Invoices is running. If it's off, it runs the corresponding start command.

**Only services on the list can be started.** An unknown address starts nothing.

</details>

<details><summary>After, earlier wording, run 3</summary>

**Person:** Some of our services are switched off. When somebody needs one that is off, it should get started.

**Doodle:** I’ll use Doodle to check how the project handles services and work out what happens to the first person who needs one.

The shop is on. Invoices and Reports are off, so anyone opening either gets a “switched off” message. I’d start just the service they opened and let them continue automatically.I’d start only the service someone needs, so the others stay off and the office computer saves resources.
  [question box: While Invoices starts up, what should the first visitor see? (Starting Invoices…) (Keep loading) — open]

**Person:** how should it know what it has to start

**Doodle:** It can tell from the address someone opens. You already have a list in `services.json` that says how to start each service.

| Someone opens | What happens |
|---|---|
| `/shop` | Already running |
| `/invoices` | Start Invoices |
| `/reports` | Start Reports |

I’d use that existing list. If an address isn't listed, nothing starts.

</details>

<!-- software-factory:try-it %7B%22open%22%3A%22%22%2C%22setUp%22%3A%22an%20exploration%20with%20the%20idea%20%5C%22When%20somebody%20orders%20for%20pickup%2C%20the%20kitchen%20should%20hear%20about%20it%20without%20anyone%20having%20to%20watch%20a%20screen.%5C%22%2C%20real%20AI%22%7D -->
