// The public feedback board: the issues of the core's own repository (the
// one its releases come from, RELEASE_SOURCE), on the code host that keeps
// it (kobbleHome, code-host.ts). Anyone with an account there sends from
// their factory with their own sign-in (the host's, as for the factory's
// board); each post is an issue there. A host drops the labels of someone
// who may not change the repository, so a post carries its kind in its
// last line (MARK); that line is also how the board tells posts apart from
// the core's other issues. Where a post stands comes from the issue: no
// label yet is "sent", the label `seen` or `planned` (set by the makers),
// and a closed issue is "done".
//
// What this person sent is kept on this computer, in the personal settings
// folder (never in git), so the page can follow each post.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import type { CodeHost, HostIssue } from "../code-host.ts";
import { Refused } from "../refused.ts";

export const KINDS = ["bug", "wish"] as const;
export type Kind = (typeof KINDS)[number];
export const STATES = ["sent", "seen", "planned", "done"] as const;
export type State = (typeof STATES)[number];

export type Post = {
  number: number;
  kind: Kind;
  title: string;
  body: string;
  thumbs: number;
  state: State;
  // When it was posted, as an ISO time.
  at: string;
  url: string;
  // Who posted it (their name on the host).
  by: string;
};

// What this person sent, or gave a 👍 to, and when.
// With the post as it was then, shown until the board lists it again.
export type Sent = { number: number; at: string; own: boolean; post?: Post };

// The last line of every post: says it came from a factory, and its kind.
export const MARK = "Sent with Kobble feedback";
const markLine = (kind: Kind) => `<sub>${MARK} · ${kind}</sub>`;
const MARKED = new RegExp(`\\n*<sub>${MARK} · (bug|wish)</sub>\\s*$`);

function stateOf(issue: HostIssue): State {
  if (!issue.open) return "done";
  if (issue.labels.includes("planned")) return "planned";
  if (issue.labels.includes("seen")) return "seen";
  return "sent";
}

function postOf(issue: HostIssue): Post {
  const marked = MARKED.exec(issue.body)?.[1];
  return {
    number: issue.number,
    kind: (marked ?? (issue.labels.includes("bug") ? "bug" : "wish")) as Kind,
    title: issue.title,
    body: issue.body.replace(MARKED, ""),
    thumbs: issue.thumbs,
    state: stateOf(issue),
    at: issue.at,
    url: issue.url,
    by: issue.by,
  };
}

// How long the board's posts are kept before they are read again.
const FRESH_MS = 5 * 60_000;

// Why there is no board: no code host keeps the core's repository.
const NO_HOST = "The feedback board cannot be reached from this factory.";

export class FeedbackBoard {
  private readonly host: CodeHost | null;
  readonly repository: string;
  private readonly file: string;
  private read: { at: number; posts: Post[] } | null = null;
  private asking: Promise<Post[]> | null = null;

  // The core's repository and its code host (none: the board is empty and
  // sending is refused), and the file of what this person sent.
  constructor(
    home: { repository: string; host: CodeHost } | null,
    file: string,
  ) {
    this.host = home?.host ?? null;
    this.repository = home?.repository ?? "";
    this.file = file;
  }

  // Where people see the board.
  url(): string {
    return this.host?.issues?.url ?? "";
  }

  // Who is signed in to the host, if anyone.
  async login(): Promise<string | null> {
    return (await this.host?.signedIn?.().catch(() => null)) ?? null;
  }

  // The posts on the board, newest first (none while nobody is signed in or
  // the board is not there), read again after FRESH_MS. Only the issues
  // with the mark: the core's own cards and issues are not posts. A search
  // that failed is not tried again before then either, and questions that
  // come while one is asked share its answer: GitHub allows few searches.
  posts(now = Date.now()): Promise<Post[]> {
    if (this.read && now - this.read.at < FRESH_MS)
      return Promise.resolve(this.read.posts);
    this.asking ??= this.search(now).finally(() => {
      this.asking = null;
    });
    return this.asking;
  }

  private async search(now: number): Promise<Post[]> {
    const issues = await this.host?.issues?.search(MARK).catch(() => null);
    const posts = issues
      ? issues.filter((one) => MARKED.test(one.body)).map(postOf)
      : (this.read?.posts ?? []);
    this.read = { at: now, posts };
    return posts;
  }

  sent(): Sent[] {
    if (!existsSync(this.file)) return [];
    try {
      const kept: unknown = JSON.parse(readFileSync(this.file, "utf8"));
      return Array.isArray(kept) ? (kept as Sent[]) : [];
    } catch {
      return [];
    }
  }

  private remember(one: Sent): void {
    if (this.sent().some((there) => there.number === one.number)) return;
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(
      this.file,
      `${JSON.stringify([one, ...this.sent()], null, 2)}\n`,
    );
  }

  private issues() {
    const issues = this.host?.issues;
    if (!issues) throw new Refused(NO_HOST);
    return issues;
  }

  // A new post, with the person's own sign-in.
  async send(kind: Kind, title: string, body: string): Promise<Post> {
    const post = postOf(
      await this.issues().open({
        title,
        body: `${body.trimEnd()}\n\n${markLine(kind)}`,
        labels: [kind],
      }),
    );
    this.remember({ number: post.number, at: post.at, own: true, post });
    this.read = null;
    return post;
  }

  // A 👍 on a post already there, followed from now on.
  async thumb(number: number): Promise<void> {
    await this.issues().thumb(number);
    this.remember({ number, at: new Date().toISOString(), own: false });
    this.read = null;
  }
}
