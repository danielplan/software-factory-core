# Search the catalogue by name (card #43)

## Request

A search box above the catalogue finds products by part of their name.

## What was built

- A search box on the catalogue page; the orders service answers
  `GET /api/products?search=…`, ignoring case.
- An empty result says so, in the shop's words.

## Tests

The service finds "oat" in "Oat milk, 1 l"; the page shows the empty state.

## Not done / limits

No spelling mistakes are forgiven; the card does not ask for it.
