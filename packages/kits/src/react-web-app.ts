// The React web app kit: a web app made with React and Vite. It recognises
// one by its packages, runs it with Vite's development server, and makes a
// new one from its own starter (starters/react-web-app): the kit's
// standards, checks and prototype mode.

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
import { installIn, starterFolder } from "./starters.ts";

const PORT = 5173;
// A phone app also uses React; these packages say it is one.
const PHONE = ["expo", "react-native"];

export const reactWebApp = defineKit({
  id: "react-web-app",
  name: "React web app",
  about: "A web app made with React and Vite.",
  kind: "react-web-app",
  screen: "desktop",
  commands: { start: "npm run dev" },
  rules: rulesOf("react-web-app"),
  port: PORT,
  detect: (folder) => {
    const file = readPackageJson(folder);
    if (!file?.packages.has("react")) return null;
    if (PHONE.some((name) => file.packages.has(name))) return null;
    if (
      !file.packages.has("vite") &&
      !file.packages.has("@vitejs/plugin-react")
    )
      return null;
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
  // What `npm run verify` of the starter runs, side by side: the longest first.
  starterCommands: {
    verify: [
      { name: "tests", command: "npm run test:coverage" },
      { name: "lint", command: "npm run lint" },
      { name: "types", command: "npm run typecheck" },
      { name: "deadcode", command: "npm run deadcode" },
      { name: "duplicates", command: "npm run duplicates" },
      { name: "format", command: "npm run format:check" },
      { name: "build", command: "npm run build" },
      {
        name: "prototypes",
        command: "npm run check:prototypes",
        after: "build",
      },
    ],
  },
  starter: starterFolder("react-web-app"),
  create: installIn,
});
