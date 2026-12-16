# Keys from outside

An account is never a `setup` entry, only a key the product reads is.
A key the product needs from outside (the keys of a sign-in with Google, a service's API key) is not a reason to stop, and never something to ask for in a comment.
Name it in the product's `product.json` under `setup` with exactly these fields:
`key` (the setting the product reads, in capitals: `GOOGLE_CLIENT_ID`), `name`, `why`, `steps` (the owner's steps to get it, one plain step each), `link` (the page where it is made) and `card` (the card's number).
Give it a made-up stand-in in `.env.example`, build so the product works with the stand-in or says plainly that it is not set up yet, and carry on.
The factory shows it to the owner under Needs setup after the build and keeps the key they paste in the product's own `.env`.
Never read, ask for or write down the real value.

## A stand-in sign-in for the feature check

The feature check runs in a copy with no account, and the agent may not make one.
When the card's feature sits behind sign-in and the product's `product.json` has no `standIns.signIn`, add one in this same card (never a card of its own):
a made-up user and password under `standIns` (`"signIn": { "user": "…", "password": "…" }`, with `about` saying the product makes that user when the stand-in setting is on),
and the product creating that user itself when that one setting is on (like `PRETEND_AI`), never by default and never in the owner's app.
A made-up login only: never a real account or a real secret.
When it cannot be made, say so in the run file: the check is then limited and the owner confirms by hand.
