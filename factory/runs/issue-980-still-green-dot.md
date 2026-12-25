# Card 980: a still green dot on a working kobold, not a bobbing hammer

## Request

[Card #980](https://github.com/danielplan/software-factory-core/issues/980):
the sidebar is calm: who is at work shows, but nothing moves all the time.

## Plan and checks

The agreed plan on the card, built as written.

- One shared `components/work-dot.tsx` (7px, success green) in the row of faces,
  on a page's row and on the card panel's Live tab; `hammer-sign.tsx` is gone.
- No `animate-breathe` on the sidebar's faces; the short fade stays.
- UI docs (status sign), sidebar and kobolds pages say the new rule.
- Checks: `packages/dashboard/test/work-dot.test.ts` renders the three places
  through Vite (the page had no test that renders a component).

## Reach

- `HammerSign` had three users: `kobold-group.tsx`, `page-kobold.tsx`,
  `panel-tabs.tsx`. All three have the dot.
- `animate-breathe` and `animate-bob` stay elsewhere (Sprocket's bar, Bolt on
  the building card, the panel's faces).
- The Board gallery: no board card changes, so no case.

## Refactor

Reviewed the diff, the callers of the removed `HammerSign` (none left) and the
kit's libraries table.

- The test counted dots with a global regular expression; now a small helper.
- The blueprint said there are no component tests; it now names the one that
  renders to markup, and that it moves to Testing Library.

## Learned

Learned: the sidebar is calm: who is at work shows, but nothing there moves all the time
Learned: the one still dot is on a working kobold in the sidebar and on a live tab, never in place of words

## Later

- Component tests with Testing Library, as the kit says: a step of its own.

## Status

built

## Result

Seen with made-up work, faked in the browser only (builder at work, one running
persona test):

![one kobold at work](issue-980-one-working.png)
![two at work](issue-980-two-working.png)
![all resting](issue-980-all-resting.png)
![hover](issue-980-hover.png)
![Live tab](issue-980-live-tab.png)
![Live tab, phone](issue-980-live-tab-phone.png)
![phone, one at work](issue-980-phone-one-working.png)
![phone, two at work](issue-980-phone-two-working.png)
![phone, all resting](issue-980-phone-all-resting.png)

With Bolt at work, the foot of the sidebar stayed the same pixel for pixel over
3 seconds, and no animation ran in the sidebar.

## Feature check

Seen with real work in the demo project: Bolt building the made cards #913 and
#914, and Doodle answering in X-1 at the same time. Nothing faked.

### Journeys

1. **Bolt at work, then Doodle too.** Switched the builder on, sent Doodle a
   message. Faces and page rows of those at work had the still 7px dot, the
   others were paler without one; "2 at work". No running animation in the
   sidebar, screenshots 0.5s apart the same. Hover and focus named the job.
   ![two at work](issue-980-check-two-working.png)
2. **Live tab**, computer and phone width: dot before "Live"; a finished card
   (#913) has no Live tab.
   ![live](issue-980-check-live-tab.png)
   ![live, phone](issue-980-check-phone-live.png)
3. **Resting and phone menu:** all resting without dots; one at work on the phone.
   ![resting](issue-980-check-resting.png)
   ![phone menu](issue-980-check-phone-menu-working.png)
4. **Not changed:** Bolt's hammer on the building card, the hammer in the status
   chip and the "Your kobolds" panel look as before; dark mode reads well.

No console errors. Not compared side by side with main.
