# Mocks: where the real thing is hard to set up

Read this with [proof.md](proof.md) when a promise needs something your copy
cannot easily have.

You may make your own stand-in for what surrounds the change: a made-up
release, a local git repository as the remote, an answer changed in the
browser, a clock set to another time, made-up data. It is the way to see a
promise that would otherwise need the owner's computer or a live service.

- **What the card itself changes is never mocked.** It runs for real and you
  see it working; the mock only stands where the change's surroundings are.
  A promise whose own code was replaced by a mock is Not proven.
- **The AI is not mocked where the real one is there** ([real-ai.md](real-ai.md)):
  only the outside world around it (the code host, a release, Claude's
  usage limit being reached).
- **Say what was mocked** in the promise's block, on a line `- **Mocked:**`
  (what, and how it differs from the real thing). The promise is then
  **Proven**, with the mock named beside the verdict: the Review page shows
  it there.
- **A mock never turns a weak sign into proof.** A reload, a version number
  or an API answer is still no proof of what a person sees (the top of
  [proof.md](proof.md)): you still look at the screen.
- **Real keys and real accounts are never looked for**, and you make no
  account (a sign-up, a database row, a token) for the product's real
  service: a mock is made-up, in your own folder or the browser. The stand-in
  sign-in your prompt lists is the product's own made-up login, not an account
  you made: use it, once ([limited.md](limited.md)).
- **Whatever you start for a mock, you stop** before your turn ends, by its
  own process id; never stop what the factory started (the products).
- A promise a mock cannot show either (it needs a real payment, a live outside
  account) is Not proven: see [proof.md](proof.md) and [limited.md](limited.md).
