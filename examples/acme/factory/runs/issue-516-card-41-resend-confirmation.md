# Send the order confirmation again when the first try fails (card #41)

## Request

A customer's confirmation email is lost when the mail service times out
(signal S-0001). Retry up to three times, then show the order as confirmed in
the shop anyway.

## What was built

- The orders service tries the mail service three times, a minute apart, and
  keeps the order's state `confirmed` whatever the mail does.
- The shop shows the order as confirmed from the order's state, not from the
  mail.

## Tests

The mail stand-in fails twice and answers on the third try: one mail is sent.
It fails three times: the order is still confirmed, and the failure is logged.

## Not done / limits

A mail that never arrives is not shown to the customer; the card does not ask
for it.
