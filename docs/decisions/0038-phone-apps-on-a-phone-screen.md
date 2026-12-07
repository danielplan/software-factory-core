---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# Phone apps show on a phone's screen

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype on the board showed its app in a computer's frame (1280 × 800
shrunk to the card) and was photographed at 1440 × 900. A phone app (an
Expo app, such as a sales rep's app) then looked like a web
page: its mobile layout stretched over a wide screen. The team judges a
phone app on a phone. A prototype runs for the whole company, so one
prototype may change a phone app in one project and a web app in another.

## Considered Options

- Keep the computer's frame for everything.
- A phone's frame for every prototype of a company with a phone app.
- The screen of the product the version changes: a phone for a product on a
  phone kit, a computer for the others.

## Decision Outcome

Chosen: the screen of the product the version changes.

- A kit says the screen its products are seen on (`screen`: `phone` for
  the Expo app kit, `desktop` for the web app kits, none for a backend). A
  product's own `screen` in `product.json` wins over its kit's.
- Once Tinker makes a version, the server reads what the prototype's branch
  changed against the base branch; the first changed product with a screen
  decides. With none changed, it is a phone only when every product with a
  screen is a phone app. The screen is kept on the prototype in the
  board's record; a prototype made before learns it when it is opened (`screen`, optional, so older boards read as a computer's).
- On a phone's screen the live app, the sketch, Tinker at work and the
  pictures are a phone: 390 × 844 at half size, in a phone-shaped frame,
  so the app shows its own mobile layout. **Bigger** opens it at its full
  phone size in its phone's frame, made smaller as a whole when the board's part of the page
  is not that tall (the prototype panel, with the chat beside it) (a shorter phone would lay the app out again and hide
  what is at its bottom). The lane's boxes are narrow and tall to fit it. Its pictures
  are taken at 390 × 844.
- A web product keeps the computer's frame. **Open** in a tab is unchanged.

### Consequences

- Good, because a phone app is seen and judged as it will be used.
- Good, because a company with phone and web apps gets the right screen
  for each prototype without a setting.
- Bad, because before the first version is made the board does not know the
  product, and shows a computer's screen unless every app is a phone app.
- Bad, because a version that changes a phone app and a web app shows on
  the screen of the first one changed.

## More Information

[Prototypes](../reference/features/prototypes.md) · [The factory folder](../reference/factory-folder.md).
