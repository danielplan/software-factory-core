// What each release of the core changes in a company's factory folder, as
// code: `software-factory upgrade` runs the migrations of every release
// after the factory's version, in order. A change a company would otherwise
// have to make by hand comes with one here; what a migration cannot decide
// alone, it leaves to the owner, said in a line.

import { join } from "node:path";

import {
  type Extension,
  ignoreAllFactoryKeeps,
  type Kit,
  saveCompany,
} from "@software-factory/core";

import { trackedWith } from "../extension-switch.ts";
import { moveOut } from "./move-out.ts";
import { projectFilesSaid } from "../project-files.ts";
import { companyOf } from "./company-of.ts";
import { decisionNumbers } from "./decision-numbers.ts";
import { cardPageSaid } from "./card-page-said.ts";
import { lessonsNotAsked } from "./lessons-not-asked.ts";
import { lookingBackBuiltIn } from "./looking-back-built-in.ts";
import { designPagesNamed } from "./design-pages.ts";
import { docsMovedByTopic } from "./docs-moved-by-topic.ts";
import { expertSwitchSaid } from "./expert-switch.ts";
import { expoVersionChecks } from "./expo-versions.ts";
import {
  addAfter,
  joined,
  nothing,
  replacedOrLeft,
  replaceIn,
} from "./file-edits.ts";
import { kindsKitsNowKnow } from "./kinds-kits.ts";
import { kitLogsSaid } from "./kit-logs.ts";
import { signalsOutOfGit } from "./signals-out.ts";
import { knowledgeShape } from "./knowledge-shape.ts";
import { retiredStepsLeftOut } from "./lines-steps.ts";
import { onePagePerStage } from "./one-page-per-stage.ts";
import { pagesGone } from "./pages-gone.ts";
import { productRulesMoved } from "./product-rules-moved.ts";
import { prototypeBackendSaid } from "./prototype-backend.ts";
import { prototypeResetSaid } from "./prototype-reset.ts";
import { lintOnceSaid } from "./lint-once.ts";
import { scratchLeftOutSaid } from "./scratch-left-out.ts";
import { sharedMemory } from "./shared-memory.ts";

export type UpgradeContext = {
  // The project, and its factory folder in it.
  project: string;
  root: string;
  kits: Kit[];
  extensions: Extension[];
};

// What a migration did, and what it leaves to the owner.
export type Migrated = { done: string[]; left: string[] };

export type Migration = {
  version: string;
  about: string;
  run: (context: UpgradeContext) => Migrated;
};

export const MIGRATIONS: Migration[] = [
  {
    version: "0.2.0",
    about: "Products of a kind a kit now knows get that kit",
    run: kindsKitsNowKnow,
  },
  {
    version: "0.2.0",
    about: "Only the tracker in use is on",
    run: ({ root, extensions }) => {
      const company = companyOf(root);
      const tracked = trackedWith(company, extensions, company.tracker);
      if (sameList(tracked.without, company.without)) return nothing();
      saveCompany(root, tracked);
      return { done: ["Switched off the trackers not in use."], left: [] };
    },
  },
  {
    version: "0.2.0",
    about: "The agents' ground rules name the board's cards",
    run: ({ root }) =>
      addAfter(
        join(root, "AGENTS.md"),
        "`update-context`.",
        "software-factory card",
        " When the factory is connected to a board, work comes from its cards: `npx software-factory card` lists, plans and readies them (`npx software-factory card help`).",
      ),
  },
  {
    version: "0.3.0",
    about: "The agents call the core pinned in the project, with npx",
    run: ({ root }) =>
      replaceIn(
        join(root, "AGENTS.md"),
        /(?<!npx )`software-factory card/g,
        "`npx software-factory card",
        "The agents' ground rules call the pinned core with npx.",
      ),
  },
  {
    version: "0.5.0",
    about: "The agents' ground rules name the knowledge base's check command",
    run: ({ root }) =>
      replaceIn(
        join(root, "AGENTS.md"),
        /run the knowledge base's checks\.(?! \(`npx)/,
        "run the knowledge base's checks (`npx software-factory check-docs`).",
        "The agents' ground rules name the command that checks the knowledge base.",
      ),
  },
  {
    version: "0.6.0",
    about:
      "The knowledge base joins the project's docs/; products are described next to their code",
    run: moveOut,
  },
  {
    version: "0.6.0",
    about: "The agents' ground rules point to docs/ for what the company knows",
    run: ({ root }) =>
      replaceIn(
        join(root, "AGENTS.md"),
        /`context\//g,
        "`docs/",
        "The agents' ground rules point to docs/ for the knowledge base.",
      ),
  },
  {
    version: "0.11.1",
    about: "Signal files stay on this computer, out of git",
    run: signalsOutOfGit,
  },
  {
    version: "0.14.0",
    about: "Runs are named after their card",
    run: ({ root }) =>
      joined(
        replacedOrLeft(
          join(root, "AGENTS.md"),
          "opens a run file in `runs/NNN-short-name.md`",
          "opens a run file named after its card, `runs/issue-<card number>-short-name.md` (no card, no run)",
          "Runs are named after their card (`runs/issue-<card number>-short-name.md`); no card, no run. Change the line in factory/AGENTS.md that names `runs/NNN-short-name.md` by hand.",
          "The agents' ground rules name a run after its card.",
        ),
        replacedOrLeft(
          join(root, "runs", "README.md"),
          "One file per piece of work, `NNN-short-name.md`, numbered in order.",
          "One file per card, `issue-<card number>-short-name.md`, written by the factory.",
          "Runs are named after their card (`runs/issue-<card number>-short-name.md`). Change the line in factory/runs/README.md that numbers runs in order by hand.",
          "The runs' README says a run is named after its card.",
        ),
      ),
  },
  {
    version: "0.14.1",
    about:
      "The core owns lefthook.yml and its scripts in package.json; the team's own hooks go in factory/hooks.yml",
    run: ({ project, root }) =>
      projectFilesSaid(project, companyOf(root).name, "0.14.1"),
  },
  {
    version: "0.15.18",
    about:
      "The factory's .gitignore names everything Kobble keeps on this computer, so Kobble never changes it while it runs",
    run: ({ root }) => {
      const added = ignoreAllFactoryKeeps(root);
      return added.length > 0
        ? {
            done: [`Added ${added.join(", ")} to the factory's .gitignore.`],
            left: [],
          }
        : nothing();
    },
  },
  {
    version: "0.15.24",
    about:
      "The factory's .gitignore names the builders' scratch folder (factory/scratch/)",
    run: ({ root }) => {
      const added = ignoreAllFactoryKeeps(root);
      return added.length > 0
        ? {
            done: [`Added ${added.join(", ")} to the factory's .gitignore.`],
            left: [],
          }
        : nothing();
    },
  },
  {
    version: "0.15.33",
    about:
      "The factory names its product's design pages (design in factory.json), found in the usual places",
    run: designPagesNamed,
  },
  {
    version: "0.15.34",
    about:
      "A prototype can start over from fresh demo data: the factory names its reset command (prototype.reset in factory.json)",
    run: prototypeResetSaid,
  },
  {
    version: "0.15.37",
    about:
      "Signals takes in interviews; Explorations shows only open boards: waiting ones become signals, ones kept for later Planned cards",
    run: onePagePerStage,
  },
  {
    version: "0.16.6",
    about:
      "Checks and tests leave the factory's scratch folder out: each product's own settings say so",
    run: scratchLeftOutSaid,
  },
  {
    version: "0.16.6",
    about:
      "Build ends with tidying up and writing down what it learned: your own lines no longer name Refactor or Record learnings",
    run: ({ root }) => retiredStepsLeftOut(root),
  },
  {
    version: "0.16.7",
    about:
      "A decision takes its card's number, and the list of decisions is written from the records",
    run: ({ root }) => decisionNumbers(root),
  },
  {
    version: "0.16.8",
    about:
      "A card has one page in place of the run file: your ground rules say so",
    run: ({ root }) => cardPageSaid(root),
  },
  {
    version: "0.16.8",
    about: "Agents are no longer asked to write lessons pages",
    run: ({ root }) => lessonsNotAsked(root),
  },
  {
    version: "0.16.8",
    about:
      "Build, Try it, Doodle, the Expert and Sieve have fewer or shorter pages: your unchanged copies of the old ones are removed",
    run: ({ root }) => pagesGone(root),
  },
  {
    version: "0.16.8",
    about:
      "The Expert's switch is gone: a team that had it off keeps that, in words",
    run: ({ root }) => expertSwitchSaid(root),
  },
  {
    version: "0.16.8",
    about:
      "Looking back at how a card was built is part of the factory: Retrospectives is gone as an extension",
    run: ({ root }) => lookingBackBuiltIn(root),
  },
  {
    version: "0.16.8",
    about:
      "A prototype runs on the real backend with only what is new mocked: your start command says where it is",
    run: prototypeBackendSaid,
  },
  {
    version: "0.16.8",
    about:
      "How every product is built stands with the kits: the template's unchanged lines leave your ground rules",
    run: ({ root }) => productRulesMoved(root),
  },
  {
    version: "0.16.8",
    about:
      "A phone app's version checks fail on a newer small release of Expo only when the change touches its packages",
    run: expoVersionChecks,
  },
  {
    version: "0.16.8",
    about:
      "The project's shared memory (factory/memory/), with what the Expert and Sieve had learned",
    run: sharedMemory,
  },
  {
    version: "0.16.11",
    about:
      "Products keep a log of what they do when nobody watches: suggested for their lint",
    run: kitLogsSaid,
  },
  {
    version: "0.16.12",
    about:
      "The knowledge base's folders are named by topic, as on the Docs page: its pages move there, and every link follows",
    run: docsMovedByTopic,
  },
  // Since 0.14.1; after the move, which brings the pages it looks for.
  {
    version: "0.16.12",
    about:
      "The knowledge base keeps its shape: the pages it lacks come from the template",
    run: ({ root }) => knowledgeShape(root),
  },
  {
    version: "0.16.12",
    about: "Lint asks once what is deprecated: suggested for your products",
    run: lintOnceSaid,
  },
];

export { companyOf } from "./company-of.ts";

function sameList(a: string[], b: string[]): boolean {
  const sorted = (list: string[]) =>
    [...list].sort((x, y) => x.localeCompare(y)).join();
  return sorted(a) === sorted(b);
}
