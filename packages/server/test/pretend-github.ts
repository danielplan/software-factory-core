// A stand-in GitHub for the tests of the board's cards: the GitHub CLI's
// answers about one board and its issues, remembering what it was told.

import type { Cli } from "../src/github-cli.ts";

const STAGES = {
  backlog: "Backlog",
  todo: "Ready",
  doing: "In progress",
  review: "In review",
  done: "Done",
};
const OPTIONS = Object.values(STAGES).map((name, n) => ({
  id: `o${String(n)}`,
  name,
  color: "GRAY",
  description: "",
}));

// The board as board.json keeps it.
export const BOARD = {
  repository: "acme/shop",
  board: 2,
  label: "*",
  stages: STAGES,
};

// How the board takes in a new issue. By default only when asked to (`gh
// project item-add`). A board with a workflow that adds new issues by itself
// has them as items already, so adding is answered with "already exists";
// `showsAfter` is how many reads of the board go by before the item shows
// (never, when Infinity); on a board that adds only when asked, it is how
// many reads go by after adding. `addFails` is what the first adding is answered
// with instead, for a failure between making an issue and adding it.
export type Taking = {
  addsItself?: boolean;
  showsAfter?: number;
  addFails?: string;
};

export function pretendGitHub(taking: Taking = {}) {
  const issues = new Map([
    [3, { title: "Invoices in euros", body: "As written.", column: "Backlog" }],
  ]);
  const said: string[] = [];
  // Which card waits for which (GitHub's "blocked by"), and which are closed.
  const blockedBy = new Map<number, number[]>();
  const closed = new Set<number>();
  // Items taken off the board (their issues stay).
  const removed = new Set<number>();
  // The labels of each issue, and the labels GitHub has been asked to make.
  const labels = new Map<number, string[]>();
  const made = new Set<string>();
  // The issues an account was assigned to ("@me": the one gh is signed in as).
  const assigned = new Map<number, string[]>();
  // Issues not on the board yet, and the reads of the board each waits for
  // before it shows; the issues made and the times adding was asked for.
  const off = new Set<number>();
  const showsIn = new Map<number, number>();
  const asked = { issues: [] as number[], adds: 0 };
  let failAdd = taking.addFails;
  const says = (out: unknown) =>
    Promise.resolve({
      code: 0,
      out: typeof out === "string" ? out : JSON.stringify(out),
      err: "",
    });
  const shown = (number: number) => {
    const left = showsIn.get(number) ?? 0;
    if (left > 0) showsIn.set(number, left - 1);
    return left <= 0;
  };
  const items = () => [
    ...[...issues]
      .filter(([number]) => !removed.has(number) && !off.has(number))
      .filter(([number]) => shown(number))
      .map(([number, issue]) => ({
        id: `item-${String(number)}`,
        fieldValueByName: { name: issue.column },
        content: {
          number,
          title: issue.title,
          url: `https://github.com/acme/shop/issues/${String(number)}`,
          repository: { nameWithOwner: "acme/shop" },
          labels: {
            nodes: (labels.get(number) ?? []).map((name) => ({ name })),
          },
          state: closed.has(number) ? "CLOSED" : "OPEN",
          blockedBy: {
            nodes: (blockedBy.get(number) ?? []).map((n) => ({
              number: n,
              state: closed.has(n) ? "CLOSED" : "OPEN",
            })),
          },
        },
      })),
    // Another repository's issue and a draft are not the factory's cards.
    {
      id: "item-x",
      fieldValueByName: { name: "Backlog" },
      content: {
        number: 1,
        title: "Elsewhere",
        url: "",
        repository: { nameWithOwner: "acme/blog" },
        labels: { nodes: [] },
      },
    },
    { id: "item-d", fieldValueByName: null, content: null },
  ];
  // An item put on top of the board, or right after another one.
  const place = (number: number, after: number | null) => {
    const entries = [...issues].filter(([one]) => one !== number);
    const moved = [...issues].filter(([one]) => one === number);
    const at = entries.findIndex(([one]) => one === after) + 1;
    entries.splice(at, 0, ...moved);
    issues.clear();
    for (const [one, issue] of entries) issues.set(one, issue);
  };
  // The board through GitHub's API: its items, its Status field, a move.
  const node = (n: number) => ({
    number: n,
    title: issues.get(n)?.title ?? "",
    state: closed.has(n) ? "CLOSED" : "OPEN",
  });
  const api = (query: string) => {
    if (query.includes("repository(owner:")) {
      const n = Number(/issue\(number: (\d+)\)/.exec(query)?.[1]);
      const blocking = [...blockedBy]
        .filter(([, on]) => on.includes(n))
        .map(([waiting]) => waiting);
      return says({
        data: {
          repository: {
            issue: {
              blockedBy: { nodes: (blockedBy.get(n) ?? []).map(node) },
              blocking: { nodes: blocking.map(node) },
            },
          },
        },
      });
    }
    if (query.includes("updateProjectV2ItemPosition")) {
      const item = /itemId: "item-(\d+)"/.exec(query)?.[1];
      const after = /afterId: "item-(\d+)"/.exec(query)?.[1];
      place(Number(item), after === undefined ? null : Number(after));
      return says({ data: {} });
    }
    if (query.includes("updateProjectV2ItemFieldValue")) {
      const item = /itemId: "item-(\d+)"/.exec(query)?.[1];
      const option = /singleSelectOptionId: "(o\d)"/.exec(query)?.[1];
      const moved = issues.get(Number(item));
      const to = OPTIONS.find((o) => o.id === option);
      if (moved && to) moved.column = to.name;
      return says({ data: {} });
    }
    const project = query.includes("items(")
      ? { id: "P1", items: { nodes: items() } }
      : { field: { id: "F1", options: OPTIONS } };
    return says({ data: { repositoryOwner: { projectV2: project } } });
  };
  // A new issue: on the board only when adding it is asked for, unless the
  // board adds new issues by itself.
  const makeIssue = (title: string, body: string) => {
    const fresh = 9 + asked.issues.length;
    asked.issues.push(fresh);
    issues.set(fresh, { title, body, column: "" });
    if (taking.addsItself) showsIn.set(fresh, taking.showsAfter ?? 0);
    else off.add(fresh);
    return says(`https://github.com/acme/shop/issues/${String(fresh)}\n`);
  };
  // Adding an issue to the board, as taking says it is answered.
  const addItem = (args: string[]) => {
    asked.adds++;
    const number = Number(/issues\/(\d+)/.exec(args.join(" "))?.[1]);
    if (failAdd) {
      const err = failAdd;
      failAdd = undefined;
      return Promise.resolve({ code: 1, out: "", err });
    }
    if (taking.addsItself)
      return Promise.resolve({
        code: 1,
        out: "",
        err: "GraphQL: Content already exists in this project (addProjectV2ItemById)\n",
      });
    off.delete(number);
    if (taking.showsAfter) showsIn.set(number, taking.showsAfter);
    return says(JSON.stringify({ id: `item-${String(number)}` }));
  };
  // An issue: read, edited, commented on, made.
  const issue = (args: string[]) => {
    const [, verb, number] = args;
    const found = issues.get(Number(number));
    const value = (flag: string) => args[args.indexOf(flag) + 1] ?? "";
    if (verb === "view" && found)
      return says({
        title: found.title,
        state: closed.has(Number(number)) ? "CLOSED" : "OPEN",
        body: found.body,
        url: `https://github.com/acme/shop/issues/${String(number)}`,
        labels: (labels.get(Number(number)) ?? []).map((name) => ({ name })),
        comments: [{ author: { login: "ana" }, body: "Euros only?" }],
      });
    if (verb === "edit" && found) {
      if (args.includes("--body")) found.body = value("--body");
      if (args.includes("--title")) found.title = value("--title");
      const now = new Set(labels.get(Number(number)));
      args.forEach((arg, at) => {
        if (arg === "--add-label") now.add(args[at + 1] ?? "");
        if (arg === "--remove-label") now.delete(args[at + 1] ?? "");
        if (arg === "--add-assignee")
          assigned.set(Number(number), [args[at + 1] ?? ""]);
        if (arg === "--remove-assignee") assigned.set(Number(number), []);
      });
      labels.set(Number(number), [...now]);
    }
    if (verb === "comment") said.push(`#${String(number)}: ${value("--body")}`);
    if (verb === "close") closed.add(Number(number));
    if (verb === "create") return makeIssue(value("--title"), value("--body"));
    return says("");
  };
  // The repository's labels: listed, and made.
  const label = (verb: string | undefined, args: string[]) => {
    if (verb === "list")
      return says(JSON.stringify([...made].map((name) => ({ name }))));
    if (verb === "create") made.add(args[2] ?? "");
    return says("");
  };
  // A new "blocked by" relation; GitHub refuses one that is there already.
  const link = (waiting: number, args: string[]) => {
    const on = Number(/issue_id=10(\d+)/.exec(args.join(" "))?.[1]);
    if (blockedBy.get(waiting)?.includes(on))
      return Promise.resolve({
        code: 1,
        out: "",
        err: "HTTP 422: Validation Failed (issue dependency already exists)\n",
      });
    blockedBy.set(waiting, [...(blockedBy.get(waiting) ?? []), on]);
    return says("{}");
  };
  const run = (args: string[]) => {
    const [first, second] = args;
    if (first === "api" && second === "user") return says("octo\n");
    if (first === "api" && second === "graphql") return api(args[3] ?? "");
    // An issue's id, and a new "blocked by" relation between two issues.
    const id = /issues\/(\d+)$/.exec(second ?? "");
    if (first === "api" && id) return says(`10${id[1] ?? ""}\n`);
    const blocked = /issues\/(\d+)\/dependencies\/blocked_by$/.exec(
      args[3] ?? "",
    );
    if (first === "api" && blocked) return link(Number(blocked[1]), args);
    if (first === "issue") return issue(args);
    if (first === "label") return label(second, args);
    if (first === "project" && second === "item-delete") {
      removed.add(Number(/item-(\d+)/.exec(args.join(" "))?.[1]));
      return says("{}");
    }
    if (first === "project" && second === "item-add") return addItem(args);
    return Promise.resolve({
      code: 1,
      out: "",
      err: `not known: ${args.join(" ")}`,
    });
  };
  const cli: Cli = {
    run,
    start: () => ({ answer: () => {}, done: Promise.resolve(1) }),
  };
  return {
    cli,
    issues,
    said,
    closed,
    removed,
    labels,
    made,
    asked,
    assigned,
  };
}
