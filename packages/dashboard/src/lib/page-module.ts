// What an extension brings to the page, as one module: the page's side of
// the plugs (the server's side is ExtensionModule, server/src/plugs/
// extension.ts). Each of Kobble's extensions is a folder
// src/extensions/<id>/ whose index.tsx exports its module; the app puts
// together only the installed ones, so a removed extension's page code is
// not mounted at all. Extensions never import each other or a core area:
// they plug in here, and the core shows what they bring.

import type { TFunction } from "i18next";
import type { ComponentType, ReactNode } from "react";

import type { FactoryState } from "../api/client.ts";
import type { HomeInput, WaitingItem } from "./home-view.ts";
import type { Page } from "./routes.ts";
import type { SettingsTabName } from "./settings-tabs.ts";

// What a page gets: the factory's state, what is open in it (an
// exploration, a persona), from the address, and what other extensions show
// on it.
export type PageProps = Readonly<{
  state: FactoryState;
  open: string | null;
  sections: ComponentType<SectionProps>[];
}>;

// What a page hands to a part another extension shows on it: the Testing
// page's people, say. `open` is what the address names after the part.
export type SectionProps = Readonly<{
  open: string | null;
  // Leaves what the address names: the page alone.
  close: () => void;
  // That persona's tests, as the page lists them.
  testsOf: (persona: string) => ReactNode;
  // Plan the next run with this persona only.
  testWith: (persona: string) => void;
}>;

// The sidebar's groups an extension's page can sit in.
export type SidebarGroup = "work";

// How big Sprocket's window is: the bar at the bottom of the page, the
// window over it, or the wide one in the middle of the page.
export type DockSize = "bar" | "window" | "wide";

// What an extension shows in Sprocket's window when Sprocket brought its
// work there (an exploration planned with Doodle): at each size, drawn by
// the extension; the core keeps the window and its size.
export type DockProps = Readonly<{
  id: string;
  size: DockSize;
  onSize: (size: DockSize) => void;
  // A page started it (New exploration, Explore on a signal): it opens as a
  // chat and goes to its canvas when something is first drawn, not as a
  // hand-over from Sprocket, which stays in the window.
  chatFirst?: boolean;
  // The work leaves the window (handed off, dropped, or opened on its own
  // page): the window is Sprocket's again.
  onDone: () => void;
}>;

// One page an extension brings, at its own address (#<id>).
export type ExtensionPage = {
  id: Page;
  Page: ComponentType<PageProps>;
  // Its row in the sidebar: the group, its icon on a tint of its colour, and
  // what it counts beside its name (drawn by the extension).
  sidebar: {
    group: SidebarGroup;
    icon: ReactNode;
    color: string;
    Count?: ComponentType<Readonly<{ state: FactoryState }>>;
  };
  // The page fills the whole window, without the sidebar (an exploration
  // that is open).
  fills?: (open: string | null) => boolean;
  // Draws nothing: reports what the extension's kobolds do now and did last
  // (useReport, lib/meet.ts), for the sidebar's "Your kobolds" and the panel.
  // The frame shows it on every page, so extensions never ask each other.
  Watch?: ComponentType<Readonly<{ state: FactoryState }>>;
  // Its work in Sprocket's window, when Sprocket brought it there.
  Dock?: ComponentType<DockProps>;
};

// What Home has read, for the blocks to draw from.
export type HomeRead = {
  state: FactoryState;
  input: HomeInput;
  waiting: WaitingItem[];
};

// The blocks an extension brings to Home, each by its id.
export type HomeBlocks = (read: HomeRead) => Record<string, ReactNode>;

// One section of the settings: its name, its tab and what it shows.
export type SettingsSection = {
  name: string;
  tab: SettingsTabName;
  body: ReactNode;
};

export type PageModule = {
  // The extension's id, as the server names it (factory.json, the
  // Marketplace).
  id: string;
  pages: ExtensionPage[];
  // Parts it shows on another extension's page, by that page's id.
  sections?: Partial<Record<Page, ComponentType<SectionProps>>>;
  blocks?: HomeBlocks;
  settings?: (words: TFunction) => SettingsSection[];
};

// The modules of the installed extensions, in the order given.
export function installedModules(
  modules: readonly PageModule[],
  addOns: FactoryState["addOns"],
): PageModule[] {
  const on = new Set(
    addOns.filter((addOn) => addOn.on).map((addOn) => addOn.id),
  );
  return modules.filter((module) => on.has(module.id));
}
