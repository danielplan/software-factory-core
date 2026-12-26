# Try it opens a phone app on your own phone (card #995)

https://github.com/danielplan/software-factory-core/issues/995

## Plan and checks

Agreed plan on the card: a QR code on Try it's page for a phone app, the web
version one tap away, the app on the phone talking only to the trial copy, a
sentence in place of the code when it cannot be, built from the parts the
prototypes and System page use, in three languages.

- [x] By tests: a code for the copy's own port; none when devices are not let
      in; none for a web product (`server/test/try-it-phone.test.ts`).
- [x] Seen: the page's states (mocked answer), a real Try it of an Expo app.
- [ ] The scan on a person's phone: open. Press Try it on a card of a phone app
      and scan the code with a phone on the same Wi-Fi that has Expo Go.

## What was built

- `server/src/extensions/factory/try-it/`: `phone.ts` (address or why not),
  `phone-settings.ts` (the app's `EXPO_PUBLIC_` addresses), `expo-go.ts` (can
  Expo Go open it), `run.ts` (`TryView.phone`).
- `dashboard/src/extensions/factory/phone-try.tsx`, `try-page.tsx`, `try-tab.ts`.

## Reach

- `TryView` is read by the try tab and the card's box (`use-try-it.ts`); the
  card's box shows no code, its "Open it again" opens the tab.
- `copyParts` gained `written`; the feature check's start is unchanged.
- The settings rewrite runs only for parts with `phone: "expo-go"`, in Try it.

## Decisions

- Not built: a message of our own on the phone after the trial ends. It needs
  something still listening on the port after the copy stopped, and whether Expo
  Go shows its answer could not be tried without a phone.
- "Another network" cannot be detected: it is said under "Nothing happens?".

## Later

- Using the app on the phone does not start the hour again.
