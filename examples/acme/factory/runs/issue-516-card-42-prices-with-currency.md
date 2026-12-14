# Show prices with the currency (card #42)

## Request

Every price in the catalogue and the basket says its currency (€ 4,20), not a
bare number (signal S-0009).

## What was built

- One price format, used by the catalogue, the basket and the order page.
- The currency comes from the shop's settings, in the customer's language.

## Tests

The price format is a unit test over three languages and a price with cents.

## Not done / limits

Only euros so far; another currency is a later card.
