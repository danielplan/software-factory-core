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
