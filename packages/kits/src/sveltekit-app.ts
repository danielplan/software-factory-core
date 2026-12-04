// The SvelteKit web app kit: a web app made with SvelteKit (Svelte and
// Vite). It recognises one by its packages, runs it with Vite's development
// server, checks it with its check script (svelte-check), makes a new one
// with SvelteKit's own starter (sv), and gives the agents Svelte's MCP
// server.

import { basename } from "node:path";

import { defineKit, type Product } from "@software-factory/core";

import {
  commandsOf,
  doesOf,
  readableName,
  readPackageJson,
  recheckCommand,
  verifyCommand,
} from "./package-json.ts";
import { rulesOf } from "./libraries.ts";

const PORT = 5173;

export const sveltekitApp = defineKit({
  id: "sveltekit-app",
  name: "SvelteKit web app",
  about: "A web app made with SvelteKit.",
  kind: "sveltekit-app",
  screen: "desktop",
  commands: { start: "npm run dev" },
  rules: rulesOf("sveltekit-app"),
  port: PORT,
  // Svelte's own MCP server: its documentation, and the autofixer that
  // checks each component the agents write.
  mcp: {
    svelte: { type: "stdio", command: "npx", args: ["-y", "@sveltejs/mcp"] },
  },
  detect: (folder) => {
    const file = readPackageJson(folder);
    if (!file?.packages.has("@sveltejs/kit")) return null;
    return {
      name: readableName(file, folder),
      commands: commandsOf({
        start: file.scripts.has("dev") ? "npm run dev" : undefined,
        verify: verifyCommand(file),
        recheck: recheckCommand(file),
      }),
    };
  },
  partsFor: (product: Product) => {
    const port = product.port ?? PORT;
    return [
      {
        id: product.id,
        name: product.name,
        area: "products",
        does: doesOf(product, "web app"),
        type: product.type ?? "screen",
        dependsOn: product.dependsOn,
        folder: product.folder,
        prepare: [{ label: "Installing packages", packages: true }],
        run: [
          "npm",
          "run",
          "dev",
          "--",
          "--port",
          String(port),
          "--strictPort",
          "--host",
          "127.0.0.1",
        ],
        port: { fixed: port },
        health: "/",
        open: "/",
        start: "auto",
      },
    ];
  },
  create: (folder) => [
    [
      "npx",
      "sv@latest",
      "create",
      basename(folder),
      "--template",
      "minimal",
      "--types",
      "ts",
      "--no-add-ons",
      "--install",
      "npm",
    ],
  ],
});
