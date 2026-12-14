# Sieve and the Backlog

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what do Hand off, Add to, Explore and Dismiss do to the issues in a thing Sieve made of the Backlog's issues?

A signal from the board's Backlog is an issue
([decision 0078](../../decisions/0078-backlog-issues-are-signals.md)): its
row says "Backlog · #N" (a link to the issue), the issue's title as what
was said and its text under it. A thing with issues in it acts on the
issues themselves:

- **Hand off** moves the issue to To do with Bolt's plan as its agreed
  plan, and makes no new card. With several issues in one thing, the oldest
  is the card; the others are closed with the comment "Moved into #N", and
  the thing's other signals go to the card as a comment.
- **Add to #N** adds the signals to the open card as a comment and closes
  the issues with "Moved into #N".
- **Explore** starts the exploration from the oldest issue (handing the
  exploration off fills that issue in); the issue stays in Backlog.
- **Dismiss** closes the issue as not planned with one line: "Dismissed by
  Sieve: <the thing's line>".

A board that cannot close an issue leaves it open: the signal is handled in
Kobble only. The open cards Sieve is given leave out the Backlog's issues,
which are signals themselves.
