# The phone simulator: phone apps tried on a phone

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Try it](try-it.md)

**Type:** Reference · Answers: how does the factory open a phone app on a simulator, what does the owner press, what must be set up, and what happens without it?

A product whose kit opens in Expo Go (`phone: "expo-go"`) can be opened on a
simulator of this computer: an Android emulator on every computer that can run
one, an iPhone simulator on a Mac. The code is
`packages/server/src/extensions/factory/phone/`
([decision 0996](../../decisions/0996-a-simulator-kobble-starts-and-closes-itself.md)).

## The agent's tool

The builder's Build and Try it steps get a `phone` tool when the card's copy
runs a phone app and a simulator works: `open`, `screen`, `screenshot`, `tap`,
`type`, `swipe`, `back`. The simulator starts at the first call and closes when
the step ends. The agent decides whether the change can be seen there; what a
simulator cannot show (camera, push messages, a real phone's sensors) stays
open in the check. A picture it keeps (`issue-<card>-phone-<name>.png`) shows
on the card's page in a phone's proportions.

The app is opened in Expo Go at the card's own copy, and reaches only that copy:
all the simulator's traffic goes through a door of Kobble's (`phone/door.ts`)
that lets this computer's addresses on the copy's ports through. For the length
of the step the app's `EXPO_PUBLIC_` settings point at the copy
(`phone/settings.ts`).

## Open on the simulator

In [Try it](try-it.md), beside the QR code and **Open in the browser**: **Open
on the simulator** opens the same version in a visible window. A Mac with both
kinds asks iPhone or Android. The tab says what it is doing while it starts.
Stopping Try it closes the simulator.

## One at a time

One simulator runs at a time on a computer (`phone/turn.ts`). Another card
waits, and says so on its line. A person goes first: an agent's simulator is
closed when the owner asks for one. It is closed after a failure too, and when
Kobble stops.

## Without one

A card is never stuck for a simulator. With none set up, too little free memory
(about 5.5 GB for Android, 4 GB for an iPhone), or an app that needs a build of
its own, the card is tried in the browser and its page says why.

## Setting it up

While a project has a phone app and no simulator works, **Needs setup** on the
Factory page holds "Phone simulator". Its popup says what it is for, its size
and licence, the steps, and what is wrong with one that is installed but does
not start. **Check again** starts it for real; the warning goes once it opens.
**Not on this computer** hides the warning on this computer only. Kobble
installs nothing by itself, and never warns about what the computer cannot
have. What was found is kept beside Kobble's own data (`phone/phone.json`).

On Android the steps are: Android Studio, one virtual device, and Expo Go on
that device. Kobble starts the device without saving anything to it.

## For a company

Nothing to do by hand: a phone app gets the tool, the button and the warning.

## Checked

`phone-simulator.test.ts`, `phone-android.test.ts`, `phone-tool.test.ts`,
`phone-settings.test.ts`, `try-it-simulator.test.ts`. The iPhone path has not
yet been run on a Mac.
