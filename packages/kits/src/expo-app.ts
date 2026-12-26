// The Expo app kit: a phone app made with Expo and React Native. In this
// first version it runs in the browser, through Expo's web support; the
// phone emulators come later. It makes a new one from its own starter
// (starters/expo-app): the kit's standards, checks and prototype mode.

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

const PORT = 8081;

export const expoApp = defineKit({
  id: "expo-app",
  name: "Expo app",
  about: "A phone app made with Expo and React Native.",
  kind: "expo-app",
  commands: { start: "npx expo start" },
  screen: "phone",
  rules: rulesOf("expo-app"),
  port: PORT,
  detect: (folder) => {
    const file = readPackageJson(folder);
    if (!file?.packages.has("expo")) return null;
    return {
      name: readableName(file, folder),
      commands: commandsOf({
        start: file.scripts.has("start") ? "npm start" : undefined,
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
        does: doesOf(product, "phone app, in the browser"),
        type: product.type ?? "screen",
        dependsOn: product.dependsOn,
        folder: product.folder,
        prepare: [{ label: "Installing packages", packages: true }],
        run: ["npx", "expo", "start", "--web", "--port", String(port)],
        // No browser opens by itself, and Expo asks nothing on the terminal.
        env: { BROWSER: "none", CI: "1" },
        port: { fixed: port },
        health: "/",
        open: "/",
        // Also on the owner's phone, in Expo Go (the System tab's QR code).
        phone: "expo-go",
        start: "auto",
        startSeconds: 240,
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
      { name: "prototypes", command: "npm run check:prototypes" },
      { name: "versions", command: "npm run deps:check" },
      { name: "doctor", command: "npm run doctor" },
    ],
  },
  starter: starterFolder("expo-app"),
  create: installIn,
});
