# How an Expo app is built

A phone app made with Expo, React Native and TypeScript.

## The libraries

Libraries first: one per job, the one named here. A job no table has gets what
the platform gives, then a widely used, maintained library, and its row, with
why, in the product's `BLUEPRINT.md` under `## Libraries` (the same columns).
Code of your own only as a row that says why no library fits. Another library
is fine when the plan or the blueprint names it and says why.

| Job                        | Library                                                                                                                                      | Why                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Screens                    | **Expo** and **React Native** with TypeScript (`expo`, `react`, `react-native`, `react-native-web`, `@expo/metro-runtime`)                   | one code base for iOS, Android and the web                             |
| Device features            | Expo and React Native Community packages, added with `npx expo install` (`expo-*`, `@expo/*`, `react-native-*`, `@react-native-community/*`) | versions that match the Expo release                                   |
| Pages and addresses        | **Expo Router** (`expo-router`)                                                                                                              | file routes and deep links                                             |
| Data from the server       | **TanStack Query** (`@tanstack/react-query`)                                                                                                 | caching, refreshing, loading and error states                          |
| Checking data from outside | **zod** (`zod`)                                                                                                                              | one schema is both the check and the type                              |
| Forms                      | **react-hook-form** with zod (`react-hook-form`, `@hookform/resolvers`)                                                                      | fields, errors and sending without hand-kept state                     |
| Texts and languages        | **i18next** with **expo-localization** (`i18next`, `react-i18next`, `expo-localization`)                                                     | keys, plurals and the phone's language                                 |
| Dates, numbers and money   | **Intl**                                                                                                                                     | the platform has it                                                    |
| Pretend backend            | **MSW** (development only)                                                                                                                   | the same pretend server for tests and prototypes                       |
| Tests                      | **Jest** (jest-expo), **React Native Testing Library**, **Maestro** (development only)                                                       | see How we test                                                        |
| Logs                       | **pino** (`pino`)                                                                                                                            | one log with levels and fields, in the browser, in Node and on a phone |

## Logs

What the product does when nobody watches (a job, an email, a payment, a
sync), and every failure, leaves a line that says what and why, without
personal data: ids and error codes, never names, addresses, or what somebody
typed. The starter has it (`src/lib/log.ts`) and logs a request that failed.

```ts
// src/lib/log.ts
import pino from "pino";
export const log = pino();

// where it happens
log.info({ order: order.id }, "sent the order email");
log.error({ order: order.id, why: error.code }, "the payment failed");
```

The lint refuses a bare `console.log` and an empty `catch`: a failure passed
over on purpose writes a line or says in a comment why not.

## Folders

```text
src/
├─ app/                Expo Router route files only: each renders one screen from a feature
├─ api/                everything that talks to the server
├─ providers/          app-wide providers above the router
├─ components/         shared presentation, one component per file with its styles
├─ hooks/              general hooks
├─ lib/                general logic without screens
├─ theme/              tokens: colours (light and dark), sizes, type
└─ features/<area>/    one folder per area: its components/, hooks/ and helpers
test/                  Jest: journeys/ (the whole app against a pretend server), unit/
```

Shared folders never import a feature, a feature never imports another, and
route files stay thin. Shared state sits in providers above the router, so work
in progress survives navigation.

- Colours come only from the theme, in a light and a dark palette; the look
  follows the phone.
- Every control has a role and a label, and a touch target of at least 44
  points.
- A bad row is skipped, never allowed to blank a whole screen.
- Addresses come from the app's settings file.

## How we test

- Journeys in Jest render the real app against the pretend server (MSW), sign
  in and use the screens as a person would. They are part of `verify`.
- Maestro flows on a simulator find elements by test id or label, never by
  position. One device, and one browser (Chromium) for the web.

## Package versions

- `deps:check` and `doctor` go through `scripts/check-versions.cjs`. A newer
  small release of Expo is only said, and fails a change that adds or changes
  a package (what `package.json` names, or the lock file; a changed script
  does not count); a package from another Expo version always fails.
- `npm run versions:fit` brings the packages to what Expo expects today. Use
  it rather than `expo install --fix`, which stops half way at a config plugin
  it cannot write into `app.config.ts`.

## What Kobble needs

- `product.json` names the commands: `start`, `verify` (every check, with
  `expo install --check` and expo-doctor) and, for a slow suite, `recheck`:
  `verify`'s checks with only the tests that failed last time.
- **Prototype mode:** the real app in the browser (Expo's web support) against
  a pretend backend in `prototype/`, with made-up data from
  `prototype/situations.ts`, or from the factory's shared world when
  `FACTORY_WORLD_URL` is set. `npm run prototype` builds it,
  `npm run prototype:live` runs it. The app reaches `prototype/` only through
  the one prototype switch, which a normal build leaves out
  (`check:prototypes`). What a phone can do and a browser cannot (background
  location, the camera) is faked in the prototype, never in the real app. What a
  prototype makes up in the product's own code says `prototype-only` beside
  it.
