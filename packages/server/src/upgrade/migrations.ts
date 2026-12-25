// What each release of the core changes in a company's factory folder, as
// code: `software-factory upgrade` runs the migrations of every release
// after the factory's version, in order. A change a company would otherwise
// have to make by hand comes with one here; what a migration cannot decide
// alone, it leaves to the owner, said in a line.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

import {
  type Extension,
  IGNORED_SIGNALS,
  ignoreAllFactoryKeeps,
  ignoreSignals,
  type Kit,
  saveCompany,
} from "@software-factory/core";

import { GIT } from "@software-factory/knowledge-base";

import { trackedWith } from "../extension-switch.ts";
import { moveOut } from "./move-out.ts";
import { projectFilesSaid } from "../project-files.ts";
import { companyOf } from "./company-of.ts";
import { decisionNumbers } from "./decision-numbers.ts";
import { cardPageSaid } from "./card-page-said.ts";
import { lessonsNotAsked } from "./lessons-not-asked.ts";
import { designPagesNamed } from "./design-pages.ts";
import { kindsKitsNowKnow } from "./kinds-kits.ts";
import { knowledgeShape } from "./knowledge-shape.ts";
import { retiredStepsLeftOut } from "./lines-steps.ts";
import { onePagePerStage } from "./one-page-per-stage.ts";
import { pagesGone } from "./pages-gone.ts";
import { prototypeResetSaid } from "./prototype-reset.ts";
import { scratchLeftOutSaid } from "./scratch-left-out.ts";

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
      "The knowledge base keeps its shape: the pages it lacks come from the template",
    run: ({ root }) => knowledgeShape(root),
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
      "Build and Try it have fewer pages: your unchanged copies of the ones that went are removed",
    run: ({ root }) => pagesGone(root),
  },
];

function joined(...all: Migrated[]): Migrated {
  return {
    done: all.flatMap((m) => m.done),
    left: all.flatMap((m) => m.left),
  };
}

// Replaces the old words in a file; when they are not there (the owner
// changed them) and the new ones are not either, says what to change.
function replacedOrLeft(
  file: string,
  old: string,
  text: string,
  left: string,
  said: string,
): Migrated {
  if (!existsSync(file)) return nothing();
  const read = readFileSync(file, "utf8");
  if (read.includes(text)) return nothing();
  if (!read.includes(old)) return { done: [], left: [left] };
  writeFileSync(file, read.replace(old, text));
  return { done: [said], left: [] };
}

// The factory's .gitignore names the signal files' folder; signal files
// already in git are left to the owner, with the command that takes them out.
function signalsOutOfGit({ project, root }: UpgradeContext): Migrated {
  const done = ignoreSignals(root)
    ? [`Added ${IGNORED_SIGNALS} to the factory's .gitignore.`]
    : [];
  const tracked = spawnSync(
    GIT,
    ["ls-files", "--", join(relative(project, root), "kobble", "signals")],
    { cwd: project, encoding: "utf8" },
  );
  const left =
    tracked.status === 0 && tracked.stdout.trim() !== ""
      ? [
          `Signal files are tracked in git; remove them from git with \`git rm -r --cached ${relative(project, root)}/kobble/signals\` (the files stay on this computer).`,
        ]
      : [];
  return { done, left };
}

// Adds text after a sentence of a file, once.
function addAfter(
  file: string,
  after: string,
  mark: string,
  text: string,
): Migrated {
  if (!existsSync(file)) return nothing();
  const read = readFileSync(file, "utf8");
  if (read.includes(mark)) return nothing();
  if (!read.includes(after))
    return {
      done: [],
      left: [`Add to factory/AGENTS.md:${text}`],
    };
  writeFileSync(file, read.replace(after, after + text));
  return { done: ["Named the board's cards in factory/AGENTS.md."], left: [] };
}

// Replaces what the pattern finds in a file, if anything.
function replaceIn(
  file: string,
  pattern: RegExp,
  text: string,
  said: string,
): Migrated {
  if (!existsSync(file)) return nothing();
  const read = readFileSync(file, "utf8");
  const changed = read.replace(pattern, text);
  if (changed === read) return nothing();
  writeFileSync(file, changed);
  return { done: [said], left: [] };
}

export { companyOf } from "./company-of.ts";

function sameList(a: string[], b: string[]): boolean {
  const sorted = (list: string[]) =>
    [...list].sort((x, y) => x.localeCompare(y)).join();
  return sorted(a) === sorted(b);
}

function nothing(): Migrated {
  return { done: [], left: [] };
}
