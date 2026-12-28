# One question at a time: the Expert asks what it noticed, and a yes sends

**It does what the card asks.** I tried it with the real AI in the demo project. The main thing works: before "what you'll get", the Expert's doubt came as **one question in its own box**, and after the yes it was not asked again. On a phone, a long question does not fit on screen with its note (first open line below).

![The Expert asks, with the real AI](issue-1177-asks-real.png)

**What is different**

- The Expert looks along while you plan, and reads the whole plan once before "what you'll get".
- **Hand off only sends.** What nobody settled goes into the plan as left to Bolt.
- You can ask **What does the Expert think?** under Not sure?, on every card of the board and at every part of the plan.
- The Expert's own points with Do it and Leave it, Let's settle it, and new house rules being proposed are gone. Confirmed rules stay.
- Also fixed on the way: a sketch could stop with "This card stopped working" on a busy computer, and the quick check crashed on a deleted file.
- Nothing to do by hand after the upgrade.

**Combined with what reached main meanwhile** ("Doodle talks like a normal agent"), after the tries below, checked by automatic tests only:

- The Expert's question now stays open when you ask something back, like Doodle's own.
- If you hand off while it is still open, its point goes to Bolt as unsettled.
- A note the Expert found in the background waits while a question is open.

**I fixed three small things**

- Pressing "ask the Expert" twice started two Expert runs.
- When Doodle said nothing of its own, the lines of "what you'll get" showed twice, once as plain text above the box. Seen live before the fix; after it, checked by an automatic test only.
- "The Expert reads the plan" stayed on screen while the plan was already on its way. Also checked by the tests only.

**What I saw**

- [x] A claim that was not true is caught

  I said only the packing room opens the shop website. The Expert answered from what the team had noted before: most orders come from a phone. Its note waited because Doodle's next question was already open.

- [x] A gap is asked as one question of the Expert's, with Let Bolt decide, and then "what you'll get" says how many points are left

  ![What you'll get, read by the Expert](issue-1177-answered.png)
  (this picture is from the build step, with made-up data)

- [x] Why? can be skimmed: what happens, the answers compared, what it did not check

  ![Why?, written by the real Expert](issue-1177-why-real.png)

- [x] Hand off sends at once, pressed twice makes one card, and the Expert does not run after the yes

  The card held the open point under "Left to Bolt to decide".

- [x] "Hand it off" typed while the Expert was reading the plan, or while its question was open, goes through

- [x] Asking on a card of the board: the card glows, then the Expert's box comes

  ![The card glows while the Expert looks](issue-1177-card-real.png)
  ![Its question, after asking on a card](issue-1177-card-asked-real.png)

- [x] The flight to Bolt, and the card once handed off

  I saw both live on a computer. The phone pictures in three languages are from the build step.
  ![On its way](issue-1177-flight.png)
  ![Handed off, on a phone in German](issue-1177-phone-de-handed-real.png)

- [x] An exploration from before, with an old point and an old "before it is sent" message, opens without buttons and can be sent

  I wrote this old talk by hand. One thing to know: a point that the old read held, and that was never answered, is not added to the plan by itself.

  ![An old talk](issue-1177-old-talk.png)

- [x] The Board gallery still holds with the Expert's face on the cards

**Still open**

- [ ] On a phone, the note, the question and all answers are in view together

  Not with real text. The chat is about 300 px high there; this question, with a line under each answer, was about 425 px, so you scroll up to read what the Expert noticed. It fits with a short question. To change it, the chat would need more room on a phone while a question waits, or the Expert's words and the answer lines would need to be shorter.

  ![The box is cut off at the top](issue-1177-phone-real.png)

- [ ] It speaks up when it should and stays silent when it should, three times each

  I saw one of each kind at most. Looks took 2 to 41 seconds. Because Doodle asks its next question quickly, a note from a background look often comes one question late.

- [ ] A sketch with two sets of buttons, and a technical plan that runs something again, are found

  I did not try these.

- [ ] Sending from Sprocket's window and with `kobble hand-off`

  Not tried live. The automatic tests cover the route `kobble hand-off` uses.

- [ ] Somebody new reads Why? in ten seconds and can say what goes wrong

  This needs a person.

**Smaller things you might notice**

- The Expert's note is sometimes three sentences, not two.
- Found beside this: #1218 (some of Doodle's steps only say "Used a tool") and #1227 (checking a page change runs every test).

**About my checks:** this computer was very busy when I tried it. After combining with main, lint, types, formatting and the tests near the change pass. In the demo project I made a few explorations and cards (#921 to #924); the builder stayed off.

<!-- software-factory:try-it %7B%22open%22%3A%22%22%2C%22setUp%22%3A%22an%20exploration%20with%20the%20idea%20%5C%22Staff%20at%20the%20packing%20table%20should%20save%20the%20day's%20orders%20as%20a%20file%20with%20one%20button.%20If%20saving%20fails%2C%20just%20leave%20yesterday's%20file%20in%20the%20same%20place%20under%20the%20same%20name.%5C%22%20real%20AI%22%7D -->
