import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { envOf, portOf } from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { KOBBLE_EXTENSIONS } from "../src/app/modules.ts";
import { copyParts } from "../src/extensions/factory/builder/copy-servers.ts";

// Two cards checked at the same time each start their own server and their
// own page, and each page talks to its own copy's server: Kobble's own
// copies all took the server's usual port, and one copy's page was checked
// against another copy's server.

const available = { extensions: KOBBLE_EXTENSIONS, kits: allKits };

function copyWithApiAndWeb(): string {
  const copy = mkdtempSync(join(tmpdir(), "copy-ports-"));
  const write = (path: string, data: unknown) => {
    mkdirSync(join(copy, path, ".."), { recursive: true });
    writeFileSync(join(copy, path), JSON.stringify(data));
  };
  write("factory/factory.json", {
    name: "Beta",
    kits: ["react-web-app", "other-code"],
    products: ["api", "web"],
  });
  write("api/package.json", { name: "api", scripts: {} });
  write("api/product.json", {
    id: "api",
    name: "API",
    kind: "other-code",
    port: 4300,
    commands: { start: "node server.mjs" },
  });
  write("web/product.json", {
    id: "web",
    name: "Web",
    kind: "react-web-app",
    dependsOn: ["api"],
    copyEnv: { API_PORT: "{port:api}", DATA: "{data}/db" },
  });
  return copy;
}

function portsIn(copy: string) {
  const parts = copyParts(copy, available);
  const api = parts.find((part) => part.id === "api");
  const web = parts.find((part) => part.id === "web");
  assert.ok(api && web);
  const root = join(copy, "factory");
  return {
    api: portOf(api, parts, root),
    apiEnv: api.env?.PORT,
    webToApi: envOf(web, parts, root)?.API_PORT,
    data: web.env?.DATA,
  };
}

test("each copy's server answers on its own port, and its page talks to it", () => {
  const copy = copyWithApiAndWeb();
  const one = portsIn(copy);
  // Its data beside the copy, never in it.
  assert.equal(one.data, `${copy}-data/db`);
  // The folder is there, so a product can make its own inside it.
  assert.ok(existsSync(`${copy}-data`));
  const two = portsIn(copyWithApiAndWeb());
  assert.notEqual(one.api, 4300);
  assert.notEqual(one.api, two.api);
  // The server is told its port, and the page the server's.
  assert.equal(one.apiEnv, String(one.api));
  assert.equal(one.webToApi, String(one.api));
  assert.equal(two.webToApi, String(two.api));
});
