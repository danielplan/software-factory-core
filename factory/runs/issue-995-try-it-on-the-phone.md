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

## Second round (after the feature check)

- The trial's backends take `HOST=0.0.0.0` when devices are let in
  (`phone-settings.ts`, `reachable`).
- The page links every web version by name, the app's first (`TryPhone.screens`).
- `phone-door.ts` adds the signed-in Expo account to the manifest, since the
  closed copy runs `EXPO_OFFLINE=1`. The guard is not loosened.
- Real run: an Expo starter with a made-up backend in `factory/scratch`, port
  places in `KOBBLE_COPY_PLACES`; door, bundle and backend answered.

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

## Feature check, round 1: back to Build

### Journeys

1. **Try it on a phone app's card** (demo project: a `phone` product from the
   Expo starter, reading Orders; card #916, local branch `factory/issue-916`;
   both stay there for round 2). With the copy's `--local` server the tab said
   why there is no code. "Open in the browser" opened the web shop, not the
   phone app.
   ![devices off](factory/runs/issue-995-check-devices-off.png)
2. **The same with devices let in** (`TryIts` run from
   `factory/scratch/try-lan.ts`, this computer's network address): the code's
   address served Expo's manifest and a bundle with the copy's backend at
   `10.0.0.187:23099`. That address refused the connection; loopback answered
   200. The manifest carried no signature.

## Feature check, round 2: all three changes are in

### Journeys

The demo project was reseeded, so the made-up `phone` product and card #916
were made again.

1. **Try it on the phone app's card** (the copy's `--local` server): why there
   is no code, and a link per web version. The phone app's link showed the
   card's title and the Orders items.
2. **With devices let in** (`TryIts` run from a script, made-up Expo account
   name `check-user`): the code's address served the manifest with that name,
   also under `/--/items`; `/status`, `/logs` and POST gave 404; the bundle's
   last value for the backend was the network address, which answered 200.
   After the stop both addresses refused.
3. **Location in the background** added on the card's branch: the sentence and
   both web links.
4. **A card of a web-only version** (#917): the tab went to the web page, no code.
5. **The page's states** in English, German and Italian, wide and 390 px, with
   a pointer and with touch (that real answer fed to the page; "no network"
   changed by hand). No sideways scroll.

Not seen: anything on a real phone.
