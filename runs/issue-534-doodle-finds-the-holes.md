# Doodle finds the holes and asks (card #534)

## Request

[Card #534](https://github.com/danielplan/software-factory-core/issues/534):
Doodle thinks the chosen way through against other data and situations, asks
about tooling and holes instead of filling them as Proposed, and only fills
what the team hands it ("you decide").

## First look

The problem is there: the guide says "You decide the rest ... and write it
on the plan" and marks lines proposed; no think-it-through step; Tech says
"which service".

## Plan and checks

1. `exploration-coach.md`: tooling in "The team decides", "You decide only what
   the team hands you", the 13 Dec lines back (test each way, look for what
   breaks it) and a "Think it through" bullet, Tech names the tool, plan lines
   decided or left to Doodle, hand-off asks open holes first. The size check lets a long file not grow, so the made-up world section moved
   to `exploration-world.md` (read every turn by `doodleGuides`) and other lines
   were tightened: the guide is 1,381 words (was 1,385).
2. `handoff-spec.md`: no _Proposed_ filling; Open points go back to the chat.
3. `exploration-prototype.md`: the cases found become states (480 words, as before).
4. Plan tool's description (`card-tools.ts`): "left to you" with the team's
   words as why. Stored shape unchanged (`agreed: false` + `why`).
5. Test in `exploration-guide.test.ts`; decision 0085, `explorations.md`.

## Decisions

- Data model, spec label (_Proposed:_) and the page's words are unchanged
  ("no new words on the page"); only what Doodle writes changes.
- No migration: the guide ships with the core.
- "On screen" checks need a real Doodle conversation (a Claude key); not
  run here. The guide text is asserted by the test instead.

## Refactor review

Reviewed the diff of the guides, the plan tool's description, the guide loader
(`doodleGuides`) and the docs against the card. No change needed: the guide
change is words only, the one code change (the world guide as a third file)
is a plain list entry, and no library or abstraction applies.

## Later

- The plan card's spec still labels a line left to Doodle `_Proposed:_`
  (`card.ts`), while the hand-off spec guide for old explorations says
  `_Left to the explorer:_`. Same meaning, two labels; one label would need a
  change to what the builder reads and its tests, so it waits for its own card.
- The coach guide is at 1,381 words, over the 1,200 limit but not growing;
  more parts (the Expert, the plan) could move into their own guide files.

## Result

**Checked by a second conversation (check-feature).** The branch changes only
what Doodle is told (guides, the plan tool's description, one doc and one
decision); the page has nothing new. I used the running product with a real
Doodle conversation (not a stand-in) in Kobble's demo project, and ran the
guide tests (`exploration-guide`, `exploration-ask-rules`, `size-check`: 26 pass).

### How to try it

Open Explorations, **New exploration**, and write: "Customers should be able
to send a voice message about a problem with their order, and support reads it
as text." Answer Doodle's questions; before it says it is ready it should have
asked who turns speech into text, with named tools.

### Journeys

1. **A person wants to start an idea about taking in audio and be asked how it
   is transcribed.** Steps: New exploration, the idea above, answer "On an
   order". Happened (second run, after the small guide fixes below): Doodle
   asked where it starts first, built a prototype with states (empty,
   recording, sent, problem), then put a choice on the board: "Which service
   turns the voice into text?" with three **named** options (OpenAI
   transcription, Deepgram, Whisper on our server) with their cost and where
   the audio goes, one recommended. Hand off stayed disabled until it was
   decided. After the pick it asked a data question (keep the audio or only the
   text) before offering the hand-off. No new console errors.
   ![the transcription choice with three named tools](factory/runs/issue-534-audio2-2.png)
2. **The same idea on the first run (before my fixes).** Doodle asked
   "hosted or local" (two kinds, no names), then picked "OpenAI speech-to-text
   API" itself and put it on the plan, and added a 2-minute limit and
   code-level lines ("MediaRecorder") as "Not discussed; sensible default".
   That is what the fixes below address.
   ![the kind-only choice](factory/runs/issue-534-audio-tooling.png)
   ![the first plan](factory/runs/issue-534-audio-plan.png)
3. **A person wants to say "you decide".** Steps: first run, answer the
   sign-in question with **You decide**. Happened: Doodle wrote
   "same sign-in with a staff role" on the plan, marked "You decide" on the
   plan page, and only then showed the summary and Hand off.
   ![ready after you decide](factory/runs/issue-534-audio-5.png)
4. **The screens around it.** Home, Explorations list and an existing
   exploration (X-2) open as before; the Plan page opens. One console error
   pair ("button cannot be a descendant of button", the Sprocket bar on every
   page) is already on every page and not from this branch.
   ![an existing exploration](factory/runs/issue-534-exploration.png)

### Fixed while checking

Two runs showed Doodle still filling holes, so I tightened `exploration-coach.md`
(words only, the test's phrases kept, 1,381 words: under the 1,385 the size
check holds the file to):

- "Hosted or local is a kind, not a tool": after the team picks a kind, Doodle
  still asks which named tool when they differ in cost, data or lock-in.
- Limits such as length or size are the team's to decide, and "a default limit
  is a hole".
- How a recording is captured (code level) stays off the plan.
- Made room by dropping "Change in place" and "so the builder knows which it
  may adjust" and a few other words.

### Not checked

- After the last wording change (the limit as a hole) I did not run Doodle
  again. The second run, with the first two fixes, still wrote "record up to 2
  minutes" as "Doodle's default" without asking: the model may still do this,
  and the owner should watch for it.
- The card's second on-screen check (in Kobble's own factory, a case with
  other data or no permission raised after a way is picked) was seen only in
  the demo project: Doodle showed empty, problem and no-mic states, asked
  whether to keep the audio, and the Expert raised staff-only access.
- A model's answer differs from run to run; two runs are not a measure.

### Later

- The prototype's choice table (three tools with a cost row) is cramped in the
  board card: the option row and the Cost/Where rows do not line up. It is
  Doodle's drawing, not a product screen.

## Knowledge base

Decision 0085 and `explorations.md` were written in the build; a lesson on
the guide's word limits is in `docs/reference/lessons/size-limits.md`. For the
factory core: nothing company-specific here to suggest. Not seen: Doodle's
real behaviour (needs a live exploration with a Claude key), so the new rules
are tested by their wording only (uncertain until seen).
