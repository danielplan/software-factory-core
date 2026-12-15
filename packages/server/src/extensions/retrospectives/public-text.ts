// What of a factory finding may go to Kobble's feedback board, which is
// public: only what went wrong in Kobble, in general words. The kobold is
// asked to write it so (look-back.ts); this is the check before sending,
// with the words checked by the board's own (feedback/team-words.ts). The
// lines from the trace stay on this computer in any case: they are never
// part of a post.

import {
  scrubbed,
  type TeamWords,
  teamsIn,
} from "../../feedback/team-words.ts";
import { Refused } from "../../refused.ts";
import type { Seen } from "./look-back.ts";

// The post for Kobble's board: what went wrong in Kobble and why it is
// Kobble's, never the lines from the trace. By itself, a finding that
// names something of the team's is refused; sent by the team, that is
// taken out.
export function publicPost(
  finding: Pick<Seen, "title" | "what" | "why"> & { times: number },
  words: TeamWords,
  by: "team" | "itself",
  version: string,
): { title: string; body: string } {
  const said = [finding.title, finding.what, finding.why];
  const teams = [...new Set(said.flatMap((text) => teamsIn(text, words)))];
  if (by === "itself" && teams.length > 0)
    throw new Refused(
      `This finding names ${teams.join(", ")}, so it waits for the team.`,
    );
  const [title = "", what = "", why = ""] = said.map((text) =>
    scrubbed(text, words),
  );
  const body = [
    what,
    why && `**Why it is Kobble's:** ${why}`,
    `Seen ${String(finding.times)} ${finding.times === 1 ? "time" : "times"}, on Kobble ${version}. Found by a retrospective.`,
  ]
    .filter(Boolean)
    .join("\n\n");
  return { title, body };
}
