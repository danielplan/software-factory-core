# Card #620: a copy that does not start says why

Card: https://github.com/danielplan/software-factory-core/issues/620

## Plan and checks

The card's agreed plan.

1. A start that times out shows the server's last lines, and says whether its
   port ever opened (`launcher/src/start-part.ts`). Check: launcher test.
2. A failed start of the copy's products is tried once more
   (`builder/copy-servers.ts`). Check: a server that never answers is tried
   twice and its own output is in the message.
3. A product declares extra ports (`extraPorts` in `product.json`), each a
   setting name and its usual port; a copy gives each its own. Check: two
   copies of such a product run at once.
4. A clash names the port and the folder, for extra ports too. The main port
   already did (`takenByAnotherCopy`). Check: launcher test.

## Reach

- `Part` gets `extraPorts`; `envOf` fills `{port:<id>:<SETTING>}`.
- The builder's session gets the extra ports' settings with the copy settings.
- Every start through `openOwnedScreens` retries: Implement, the feature check,
  a try-out, a card's Try it.
- The System page shows the longer problem text as written; titles unchanged.

## Where it stands (2026-12-24)

- All four steps are built and the latest main is merged in.
- The owner's later comment (a fixed port held from another folder, S-0011) is
  answered by the plan's steps 3 and 4: main ports already moved per copy,
  declared extra ports now do too, and a clash names the port and folder.
  A port a program opens without declaring it still cannot be moved.
- Not seen on screen: a start that times out, on the System page or a card
  (launcher and server tests cover the text).

## Refactor review

Looked at the diff against its callers (the steps that start a copy's products,
`productSettingsOf`, the two places that move ports). No new library and no file
past a limit. One cleanup: the launcher tests take `freePort` straight from
`fixtures/waiting.ts`, not handed on by `fixtures/parts.ts`.
