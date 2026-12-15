import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import { listProjects } from "@software-factory/core";

import { appToken, OWNER_TOKEN_FILE } from "../src/app-token.ts";
import { aHome, aProject, hub } from "./hub-helpers.ts";

test("the owner's assistant presses the hub's buttons with the owner token, nobody else", async () => {
  const home = aHome();
  const shop = aProject("shop", []);
  const portal = aProject("portal", []);
  const started = await hub({ home, open: shop });
  const press = (headers: Record<string, string>) =>
    fetch(`${started.address}/api/projects/add`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({ folder: portal }),
    });
  // No header and no token, or a wrong token: refused, nothing added.
  assert.equal((await press({})).status, 403);
  appToken(join(shop, "factory"), false, OWNER_TOKEN_FILE);
  assert.equal((await press({ authorization: "Bearer wrong" })).status, 403);
  assert.equal(listProjects(home).length, 1);
  // The app token is not the owner token.
  const app = appToken(join(shop, "factory"));
  assert.equal((await press({ authorization: `Bearer ${app}` })).status, 403);
  // The owner token from this computer works.
  const owner = appToken(join(shop, "factory"), false, OWNER_TOKEN_FILE);
  const added = await press({ authorization: `Bearer ${owner}` });
  assert.equal(added.status, 200);
  assert.equal(listProjects(home).length, 2);
  await started.stop();
});
