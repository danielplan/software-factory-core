# Lessons: a server in a reused copy

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: why can a feature check in a reused copy see an earlier card's server, and how is that told apart from a broken build?

- **A server can keep running the branch the copy has left.** A check opened
  a new History tab and read "The factory answered something this page cannot
  read": the page was built from the card's branch, but the server had started
  before the copy switched to it, and its answer lacked the new fields. The
  restart control restarted the page and refused the server ("not owned by
  this check"), so nothing could be proven until the owner stopped it. Keep:
  on that message, compare when the server started with when the copy switched
  branch; when the server is older and not yours to stop, say that the check
  could not run and ask for it to be stopped. It is not a fault of the card
  ([card 755](../../../factory/runs/issue-755-run-history.md)).
