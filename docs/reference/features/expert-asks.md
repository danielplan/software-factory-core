# The Expert asks before the drawing, and Why? explains

> **Switched off (21 Dec 2026).**
> The Expert teaches and gives its opinion on the interface and the technology.
> It does not ask about the team's business.
> `ASKS_ABOUT_BUSINESS` in `expert-asks.ts` is `false`, so no question comes before the first drawing or hand-off.
> The step, its guide and its tests stay for when it is wanted again.

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: when does the Expert ask the team a question, how does the team answer it, and what does Why? give?

## What it does

The Expert checks what is drawn well, but it never asked the team about
their own business, so the questions nobody thought to ask stayed unasked.
Now, before Doodle draws anything, the Expert asks the team one question
about how the change really happens in their business, or says nothing when
nothing is open ([decision 0104](../../decisions/0104-the-expert-asks-before-it-checks.md)).
It is a step of its own, with its own guide (`expert-asks.md`), apart from
the Expert's points (`expert.md`, [the Expert does its point](expert-does.md)).

## The journey

1. **When it asks** (`expert-asks.ts`, `ExpertAsks.gate`). Doodle's first
   drawing is the moment: a drawing or a comparison table (the `draw`
   tool), or a new prototype (`prototype` `start` from a way or
   a choice). The tool first runs the Expert's ask turn. Once per
   exploration: when the board already has a drawing, a choice or a
   prototype, or a question was asked, nothing is asked. Once more before
   hand-off, when Doodle calls `hand_off`: the turn is told what the team
   answered and asks only about what is still assumed and important; it is
   asked once per exploration (a question with `when: "hand-off"` is in the
   chat, or the turn had nothing). The Hand off button is not gated. It
   needs the exploration's idea, and followed the Expert's switch, gone since
   [0985](../../decisions/0985-explore-is-one-open-talk.md): with it
   off, the Expert asks nothing by itself.
2. **The turn.** A read-only conversation of its own that reads `docs/` and
   nothing else (`Read`, `Grep`, `Glob`; no web, no shell), with the guide
   `expert-asks.md` and the plain-words part of `expert-answer.md`. It reads
   the idea, the board, the plan card and the chat (the last 40 messages, so
   it sees what was answered). It ends with one JSON block: `question`
   (`ask` at most 140 letters, `takes_for_granted` at most 110,
   `would_change` at most 140) or `{"question": null}`. A part too long, or
   a prototype named by its letter, is asked for again, once. A turn that
   fails or has no block counts as nothing to ask. It uses the model for
   talking, like the Expert's other turns; the usage log's `expert-asked`
   event says which (`model`), with the question, what it takes for granted,
   what would change and the next ones it kept (`also`), or `nothing` or
   `failed`.
3. **A question, not a point.** One chat message from the Expert: its words
   are the question, and `question: { when, takes, answered? }` is kept with
   it in `conversation.md`. The page shows the question and "I'm asking
   because the plan assumes …" (`takes`), with no Fix it, Keep it or Why?,
   and, while it is open, a quiet line: answer in the chat, or write "skip".
4. **Doodle waits.** The tool that asked refuses Doodle with the question
   and "do not draw yet: the answer comes first"; while a question is open,
   every drawing, first prototype or hand-off call is refused the same way
   (`openQuestion`). The team's next words (not an `@Expert` question)
   mark the question answered (`teamSaid`, in `ExplorationTalks.say`);
   "skip" or any reply continues at once. Doodle hears the question and
   what it takes for granted with those words (`chat-news.ts`), draws with
   the answer, and does not ask it again.
5. **Why? explains** (`expert-explains.ts`, `whyPoint`). A short turn of
   the Expert's own, with no tools and its whole guide, explains the point:
   why it matters for this team, one small worked example with a name and
   figures, the principle by its name, in at most six short lines (asked
   again once when longer, then cut). The point's own `why` line is not
   repeated; when the turn cannot be made, that line is the reply, as
   before. It shows as a reply quoting the point. The same for a remark
   (a point with no change): Why? explains the worry; the team writes back
   in the chat, which Doodle hears like any words.

## Not here

- No question about a company's own matters is written into a guide
  ([decision 0049](../../decisions/0049-the-expert-rests-every-point-on-known-knowledge.md)):
  the question always comes from the exploration's idea, board, plan and
  chat.
- Nothing a company writes changes, so there is no migration.

## What was checked

`packages/server/test/expert-asks.test.ts` (the question before a choice
and before a first prototype, hand-off asked once more, nothing to ask, a
second try refused while open, a board past its
first drawing, the usage log), `expert-decides.test.ts` (Why? explains and
falls back), `packages/core/test/conversation.test.ts` (the question is kept
and read back). All 18 focused tests passed after merging main. The
[independent live check](../../../factory/runs/issue-692-expert-asks.md#independent-check-after-merging-main)
proved all nine promises with the real Expert and Doodle. It used fresh
business scenarios and a visual-only change, and recorded the chat, drawings,
reopening, Why? replies and hand-off in screenshots.
