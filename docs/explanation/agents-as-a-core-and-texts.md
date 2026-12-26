# An agent is a core with texts and tools

[Knowledge base](../index.md) · [Explanation](index.md)

**Type:** Explanation · Answers: how is an agent of the studio made, so that a team can see and change it without breaking it?

Sieve, Doodle and the Expert are made this way
([decision 0921](../decisions/0921-sieve-is-an-open-agent.md),
[0985](../decisions/0985-explore-is-one-open-talk.md)).

## What is stable

The page, the records, the tools and the promises are code. They are the same
in every factory and only an upgrade changes them. The code never reads
meaning from the agent's texts, and the page never depends on their words.

## What can be changed

How the agent works is a folder of texts: its goal (`SKILL.md`), a few pages
of advice (`docs/`) and the list of its tools (`tools.md`). Kobble ships the
folder; a project's own folder replaces a file of the same name or adds one,
and an upgrade leaves it alone. One page, `our-way.md`, is the project's
always: the agent adds a line there when somebody corrects the same thing
twice, and anyone can read and change it.

In Build and Try it, a line in these texts stays only when the agent can't
know it by itself, or when breaking it does real harm. A new line has to pass
that too ([decision 1023](../decisions/1023-a-line-stays-only-when-it-passes-the-test.md)).

## What Kobble promises

Whatever the texts say, the tools refuse what would break a promise, and say
why, so the agent can try again. For Sieve: what people said is never changed,
no signal is lost, nothing new is decided without a person, and what is put
away has a reason and can be brought back. For Doodle and the Expert: what a
person wrote, drew or added is never changed by an agent, no version is lost,
a card cannot reach the page, the sign-in or the network, and only a person
sends or drops. A promise that only a text made
would be a hope.

## What the person sees

One button shows the real files, the tools and what the agent did last, to
read. While it works, the page says what it does, from the tool in use, so it
is always true. There is no prompt field and no setting.
