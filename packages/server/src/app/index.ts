// The server's published entry, kept in the app, which puts the parts
// together: what an app that embeds the factory may use. Starting a
// project's factory (with kits and extension modules of its own, which
// extensions run, headless or not), and the shape of an extension module
// and what the host gives it. Its kits and extensions are written with the
// core's published API (@software-factory/core). Anything not exported here
// is the server's own and may change in any release.

export {
  type FactoryStart,
  type NotStarted,
  startFactory,
  type StartedFactory,
} from "./start.ts";
export type {
  Answer,
  ExtensionModule,
  Host,
  Served,
} from "../plugs/extension.ts";
export type { Offers, PlugBoard, PlugName, Plugs } from "../plugs/index.ts";
