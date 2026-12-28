// What the factory's own checks say beyond a product's verify command: the
// libraries no table names, a team extension the factory would refuse, a
// knowledge base out of shape. Each is said as a failed check ("" when it
// passes).

import { existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  knowledgeBaseOf,
  loadFactory,
  readTeamExtensions,
  run,
  TEAM_EXTENSIONS_FOLDER,
} from "@software-factory/core";
import { unlistedPackagesOf } from "@software-factory/kits";

import { checkKnowledge } from "../../../knowledge-check.ts";
import { mocksLeft } from "../../../prototypes/mocks/files.ts";
import { touches } from "./touches.ts";

// The touched products that depend on a package neither their kit's
// libraries table nor their blueprint's names, said as a failed check; ""
// when there is none. With the base branch, only the packages the branch
// adds count: one the product had before is not this card's to settle.
export async function libraryReport(
  copy: string,
  available: Available,
  changed: string[],
  base?: string,
): Promise<string> {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return "";
  const reports = await Promise.all(
    loaded.products
      .filter((product) => touches(copy, product.folder, changed))
      .map(async (product) => {
        const kit = loaded.kits.find((one) => one.id === product.kit);
        const unnamed = unlistedPackagesOf(product.folder, kit?.rules ?? []);
        const had =
          base === undefined
            ? []
            : await packagesAt(copy, base, product.folder);
        const missing = unnamed.filter((name) => !had.includes(name));
        if (missing.length === 0) return "";
        const list = missing.map((name) => "- `" + name + "`").join("\n");
        return [
          `### ${product.name}: libraries no table names`,
          list,
          `Each job has one library, named in the libraries table of the kit's page (\`npx software-factory rules ${product.id}\`). ` +
            "Use the library the table names for that job instead; " +
            "when the job is not there, add a row with the job, the library and why to the product's `BLUEPRINT.md` under `## Libraries` (the same columns), " +
            "or to the table on a page it links to. " +
            "Write the package's exact name in the Library column, in backticks.",
        ].join("\n\n");
      }),
  );
  return reports.filter((report) => report !== "").join("\n\n");
}

// The packages a product depended on in the base branch; none when it had
// no package file there.
async function packagesAt(
  copy: string,
  base: string,
  folder: string,
): Promise<string[]> {
  const file = [...relative(copy, folder).split(sep), "package.json"]
    .filter((part) => part !== "")
    .join("/");
  try {
    const read = JSON.parse(
      await run("git", ["-C", copy, "show", `origin/${base}:${file}`]),
    ) as { dependencies?: Record<string, string> };
    return Object.keys(read.dependencies ?? {});
  } catch {
    return [];
  }
}

// The team's extensions the factory would refuse to load, said as a failed
// check, when the branch changed any; "" when it did not or all pass. The
// same checks run when the factory loads them, so a pull request never
// brings an extension that is then left out.
export function extensionsReport(
  copy: string,
  available: Available,
  changed: string[],
): string {
  const folder = `${FACTORY_FOLDER}/${TEAM_EXTENSIONS_FOLDER}/`;
  if (!changed.some((file) => file.startsWith(folder))) return "";
  const { problems } = readTeamExtensions(
    join(copy, FACTORY_FOLDER),
    available.extensions,
  );
  if (problems.length === 0) return "";
  const list = problems.map((problem) => `- ${problem}`).join("\n");
  return `### Your team's extensions: not loaded\n\n${list}\n\nThe factory leaves out an extension that fails these checks. Fix each one in its folder, following the extension guide (\`extension-guide.md\` in the factory skill's guides).`;
}

// The knowledge base's checks (its shape, its pages, its links), said as a
// failed check when it has faults: a pull request never leaves the team's
// knowledge base broken or out of shape. A project with no knowledge base
// yet gets one with the upgrade, not here.
export async function knowledgeReport(copy: string): Promise<string> {
  const root = join(copy, FACTORY_FOLDER);
  if (!existsSync(knowledgeBaseOf(root))) return "";
  const { faults } = await checkKnowledge(root);
  if (faults.length === 0) return "";
  const list = faults.map((fault) => `- ${fault}`).join("\n");
  return `### The knowledge base (docs/)\n\n${list}\n\nBring it in line, as the knowledge base's own guide says (\`docs/guides/maintain-the-knowledge-base.md\`).`;
}

// A prototype's mocks still in the branch: the card is built for real only
// when none is left.
export function mocksReport(copy: string): string {
  const left = mocksLeft(copy);
  if (left.length === 0) return "";
  return [
    "### Mocks of the prototype are left",
    left.map((file) => `- \`${file}\``).join("\n"),
    "Build each for real (the request in the backend, or what was said to stay made up), then delete its file (`git rm`). No card is done while one is left.",
  ].join("\n\n");
}
