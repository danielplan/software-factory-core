# #996 Phone apps are tried on a simulator, by the factory and by you

Card: https://github.com/danielplan/software-factory-core/issues/996 (the agreed plan is on the card).

## Try-out (done, on Linux with Android; the iPhone lines stay open for a Mac)

App: the Expo starter with a notes screen and three planted faults (Save button behind the
keyboard, a colour only wrong on the phone, a list that does not scroll). The agent got the
promises and the phone tool only (claude, sonnet-5-6), five runs with Maestro, three with mobile-mcp.
The emulator was the Pixel 10a AVD, `-read-only -no-window`, Expo Go 58.0.7.

| Tool | App opened | Keyboard fault | Colour | List | Agent time |
| --- | --- | --- | --- | --- | --- |
| `maestro mcp` | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 | 106 to 168 s |
| `@mobilenext/mobile-mcp` 1.0.24 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 64 to 72 s |

Start of the phone and app: 43 to 80 s. Memory: the emulator's processes 4.9 GB, Expo's
bundler 0.5 GB, on a computer with 30 GB where other work was running beside it (13 GB free).
An earlier Maestro run does not count: the keyboard fault was not really planted (Android moved
the button above the keyboard by itself).

**Chosen: mobile-mcp.** As reliable, twice as fast, an npm package (no Java, no 350 MB download).

Also seen: `-http-proxy http://127.0.0.1:9` cuts the emulator off from the outside (the app's
`fetch` to example.com and 1.1.1.1 fails) while `adb reverse` still reaches the copy (#993).
Expo Go opens with its developer menu: tap Continue, then Back.

## Plan and checks

1. Server `extensions/factory/phone/`: what the computer has, the turn (one at a time, a person
   first), starting and closing Android and iOS, the agent's "phone" tool (forwards to mobile-mcp).
2. Try it: **Open on the simulator**.
3. Needs setup: the simulator warning, its popup, Check again, Not on this computer; the card
   page's "Tried in the browser only" line; phone pictures in phone proportions; three languages.

## Reach

- Needs setup (`setup-keys.tsx`), Factory page. Try it page (`try-page.tsx`, `phone-try.tsx`),
  its routes and `TryIts` stop paths. Card page (`page-view.tsx`). The agent turns that get a
  browser (`build-agent.ts`). Kit `expo-app` (`phone: "expo-go"` marks a phone app).

## Where it stands

All three steps are built. Docs: [the phone simulator](../../docs/reference/features/phone-simulator.md),
decision 0996.

Seen: the real stack (emulator, door, Expo Go, mobile-mcp) with a test app, by a script; in the
running page the warning after a real start failed (Expo Go missing on the device), its popup
also at 375 px, and Not on this computer. The card page's line and Try it's simulator states were
seen with mocked answers.

Board gallery: its cards are an exploration's board, which this does not change; the card page's
new line is on the demo's review card #900 (`scripts/kobble-demo-board.ts`).

Not proven: the iPhone path (no Mac); a full card from To do to Review by a running factory;
Open on the simulator with a visible window; the warning leaving after a real start, in the page;
German and Italian screens; the iPhone memory figure and the popup's sizes are estimates.

## Noticed

- `packages/dashboard/.env` and `packages/server/.env` have no example file a copy could use.
- On an Android 17 emulator, Expo Go's own `fetch` to `10.0.2.2` behind the proxy never
  answered (cause unknown); the copy's settings use `localhost`, which works.
