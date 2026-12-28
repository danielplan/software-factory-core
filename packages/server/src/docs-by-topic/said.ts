// What the move of the docs did, in words for a person who is not a
// developer: what is done, and what is left for them to look at.

import type { ByTopic } from "@software-factory/knowledge-base";

const MANY = 3;

const count = (many: number, one: string, more = `${one}s`): string =>
  `${String(many)} ${many === 1 ? one : more}`;

const both = (words: string[]): string =>
  words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} and ${words.at(-1) ?? ""}`;

export function saidOf(plan: ByTopic): { done: string[]; left: string[] } {
  const from = [...plan.moved.keys(), ...plan.gone];
  const pages = from.filter((file) => file.endsWith(".md")).length;
  const others = from.length - pages;
  const rest = others > 0 ? ` and ${count(others, "other file")}` : "";
  const done: string[] = [];
  if (from.length > 0)
    done.push(
      `Moved ${count(pages, "page")}${rest} of docs/ into the folders named by topic, as on the Docs page.`,
    );
  if (plan.corrected.length > 0)
    done.push(
      `Corrected links and paths in ${count(plan.corrected.length, "file")}.`,
    );
  for (const { into, from: old, there } of plan.together)
    done.push(
      there
        ? `Added to docs/${into} what ${both(old.map(inDocs))} said beyond it.`
        : `Brought ${both(old.map(inDocs))} together in docs/${into}.`,
    );
  if (plan.replaced.length > 0)
    done.push(
      `${both(plan.replaced)} had the old template's words, unchanged: ${plan.replaced.length === 1 ? "it has" : "they have"} the new one's now.`,
    );
  return { done, left: leftOf(plan) };
}

const inDocs = (page: string): string => `docs/${page}`;

function leftOf(plan: ByTopic): string[] {
  const left = plan.renamed.map(
    ({ from, wanted, to }) =>
      `docs/${from} is now docs/${to}, because docs/${wanted} is another file: give it the name you want, or join the two.`,
  );
  if (plan.explain.length > 0)
    left.push(
      `${both(plan.explain)} ${plan.explain.length === 1 ? "explains" : "explain"} the old folders in your own words: say there how the folders are named now (design/, features/, built/, guides/, decisions/, lessons/).`,
    );
  const named = [...plan.named].map(
    ([file, lines]) => `${file}:${lines.join(",")}`,
  );
  if (named.length > 0) {
    const many =
      named.length > MANY ? `in ${count(named.length, "file")}` : "here";
    left.push(
      `An old folder is still named, or a path reads as one of docs/, ${many}; put right the ones that mean docs/: ${named.join(" · ")}`,
    );
  }
  return left;
}
