import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { Tabs } from "radix-ui";
import { createElement, type FunctionComponent, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider } from "react-i18next";
import { createServer, type ViteDevServer } from "vite";

// The sidebar is calm: a working kobold has a small still green dot, a
// resting one has none, and nothing about either moves. The card panel's
// Live tab has the same dot. The components are rendered as the page does.

let vite: ViteDevServer;

before(async () => {
  vite = await createServer({
    configFile: false,
    root: fileURLToPath(new URL("..", import.meta.url)),
    resolve: {
      alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
    },
    appType: "custom",
    logLevel: "silent",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
});

after(async () => {
  await vite.close();
});

async function render(
  path: string,
  name: string,
  props: object,
  around: (child: ReactNode) => ReactNode = (child) => child,
): Promise<string> {
  const module = await vite.ssrLoadModule(path);
  const words = await vite.ssrLoadModule("/src/i18n/messages.ts");
  const Component = module[name] as FunctionComponent<object>;
  return renderToStaticMarkup(
    createElement(I18nextProvider, {
      i18n: words.i18n as never,
      children: around(createElement(Component, props)),
    }),
  );
}

const DOT = /<span[^>]*data-work-dot[^>]*>/g;

test("in the row of faces only the working kobold shows the dot", async () => {
  const html = await render(
    "/src/components/meet/kobold-group.tsx",
    "KoboldGroup",
    { now: { builder: "Building #9001" }, building: 9001 },
  );
  const faces = html.split("<button").slice(1);
  const bolt = faces.find((face) => face.includes("Bolt: Building #9001"));
  assert.ok(bolt, "Bolt's words for a screen reader");
  // Every face keeps its dot, so it can fade in and out; only one is seen.
  assert.match(bolt, /data-work-dot[^>]*opacity-100/);
  for (const face of faces.filter((one) => one !== bolt)) {
    assert.match(face, /Resting/);
    assert.match(face, /data-work-dot[^>]*opacity-0/);
  }
  assert.doesNotMatch(html, /animate-(breathe|bob)/);
});

test("on its page's row a kobold has the dot only while it works", async () => {
  const path = "/src/components/layout/page-kobold.tsx";
  const working = await render(path, "PageKobold", {
    page: "build",
    doing: { builder: "Building #9001" },
  });
  assert.equal(working.match(DOT)?.length, 1);
  assert.match(working, /sr-only">Bolt[^<]*Building #9001</);
  assert.doesNotMatch(working, /animate-(breathe|bob)/);

  const resting = await render(path, "PageKobold", {
    page: "build",
    doing: {},
  });
  assert.doesNotMatch(resting, DOT);
  assert.match(resting, /sr-only">Bolt</);
});

test("the Live tab is there only while an agent works, with the dot", async () => {
  const tabs = (working: boolean) =>
    render(
      "/src/extensions/factory/panel-tabs.tsx",
      "TabList",
      { working, count: 0 },
      (child) => createElement(Tabs.Root, { value: "card", children: child }),
    );
  const live = await tabs(true);
  assert.equal(live.match(DOT)?.length, 1);
  assert.match(live, /data-work-dot[^>]*><\/span>Live</);
  assert.doesNotMatch(live, /<svg/);
  const card = await tabs(false);
  assert.doesNotMatch(card, DOT);
  assert.doesNotMatch(card, />Live</);
});
