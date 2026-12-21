// A report to Kobble's feedback board, as Sprocket and the factory send it: what Kobble did
// and what was expected, in general words. The board is public, so what is
// the team's or a secret is taken out first (team-words.ts). Before a new
// post is made, the board is read: when a post already says the same, it
// gets a 👍 instead, so the makers see how many hit the same thing without
// a second post to read.

import { Refused } from "../refused.ts";
import type { FeedbackBoard, Kind, Post } from "./board.ts";
import { scrubbed, type TeamWords } from "./team-words.ts";

// The part of the board a report uses.
export type ReportBoard = Pick<FeedbackBoard, "posts" | "send" | "thumb">;

export type ReportInput = {
  kind: Kind;
  title: string;
  // What Kobble did, and what was expected instead.
  what: string;
  expected: string;
};

export type Reported = {
  number: number;
  url: string;
  title: string;
  // A 👍 on the post that was there, no new post.
  thumbed: boolean;
  // Something of the team's, or a secret, was taken out of the words.
  takenOut: boolean;
};

// Words too small or too common to tell two posts apart.
const LITTLE = new Set([
  "the",
  "and",
  "for",
  "with",
  "when",
  "that",
  "this",
  "from",
  "its",
  "not",
  "but",
  "are",
  "was",
  "has",
  "have",
  "does",
  "should",
  "although",
  "even",
  "kobble",
]);
// Two titles say the same when this share of their words is shared, and at
// least this many words are.
const SAME = 0.6;
const AT_LEAST = 3;

function wordsOf(title: string): Set<string> {
  const found = title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(found.filter((word) => word.length >= 3 && !LITTLE.has(word)));
}

// The open post whose title says the same as this one, if any.
export function similarPost(posts: Post[], title: string): Post | undefined {
  const mine = wordsOf(title);
  let best: { post: Post; score: number } | undefined;
  for (const post of posts) {
    if (post.state === "done") continue;
    const theirs = wordsOf(post.title);
    const shared = [...mine].filter((word) => theirs.has(word)).length;
    const score = shared / (mine.size + theirs.size - shared || 1);
    if (shared >= AT_LEAST && score >= SAME && score > (best?.score ?? 0))
      best = { post, score };
  }
  return best?.post;
}

export async function report(
  board: ReportBoard,
  words: TeamWords,
  version: string,
  input: ReportInput,
  // Who found it, said on the post.
  by = "Sprocket",
): Promise<Reported> {
  const said = [input.title, input.what, input.expected].map((text) =>
    text.trim(),
  );
  const [cleanTitle = "", what = "", expected = ""] = said.map((text) =>
    scrubbed(text, words),
  );
  if (!cleanTitle || !what) throw new Refused("Say what Kobble did.");
  const title = cleanTitle.slice(0, 200);
  const takenOut = [cleanTitle, what, expected].some(
    (text, at) => text !== said[at],
  );
  const same = similarPost(await board.posts(), title);
  if (same) {
    await board.thumb(same.number);
    return {
      number: same.number,
      url: same.url,
      title: same.title,
      thumbed: true,
      takenOut,
    };
  }
  const body = [
    what,
    expected && `**Expected:** ${expected}`,
    `Seen on Kobble ${version}. Sent by ${by}.`,
  ]
    .filter(Boolean)
    .join("\n\n");
  const sent = await board.send(input.kind, title, body);
  return {
    number: sent.number,
    url: sent.url,
    title: sent.title,
    thumbed: false,
    takenOut,
  };
}
