// Doodle's message in the exploration's chat: its face and name, what it is
// on (making or changing a prototype) with a running clock while it works,
// what it does now and the changes next in line. Once it is done, the
// message shrinks to one quiet line, "Doodle changed prototype A · 34 s",
// that shows the prototype on the board: what changed is there to see, so
// its last words (files, code) stay out of the chat. When it could not, it
// says so plainly, in a warm tint, with its words.

import { useTranslation } from "react-i18next";

import type { ExplorationPage, VersionRun } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Message } from "@/components/ui/message";
import { Markdown } from "@/components/markdown";
import { memberOf } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

import { useNow } from "./board/prototype-making";
import { MemberAvatar } from "./member-avatar";
import { QuietLine } from "./quiet-line";
import { prototypeThing, useShowOnBoard } from "./show-on-board";
import {
  clockOf,
  headlineOf,
  jobNow,
  type JobNow,
  timeOf,
} from "./tinker-words";

type Said = ExplorationPage["talk"]["messages"][number];

export function TinkerSaid({
  said,
  page,
}: Readonly<{ said: Said; page: ExplorationPage }>) {
  const t = useTranslation().t;
  const member = memberOf("explorer");
  const { job } = said;
  if (!job) return null;
  const run = page.runs.find((one) => one.version === job.prototype);
  const now = jobNow(job, run);
  const working = now === "working";
  if (now === "done") return <Done job={job} page={page} />;
  return (
    <Message className="max-w-[94%] text-[13px]">
      <MemberAvatar>
        <KoboldHead
          size={26}
          hat={member.hat}
          color={member.color}
          className={cn(working && "motion-safe:animate-bob")}
        />
      </MemberAvatar>
      <div
        className={cn(
          "grid min-w-0 gap-1 rounded-xl rounded-tl-md border px-3 py-2",
          TINTS[now],
        )}
        style={
          working
            ? {
                borderColor: `${member.color}40`,
                background: `${member.color}10`,
              }
            : undefined
        }
      >
        <div className="flex items-baseline gap-3">
          <span
            className="text-[11px] font-semibold"
            style={{ color: member.color }}
          >
            {member.name}
          </span>
          <Clock job={job} now={now} />
        </div>
        <p className="font-medium text-foreground">{headlineOf(job, now, t)}</p>
        {working && <Doing doing={run?.doing ?? null} />}
        {said.text && (
          <div className="text-foreground-2">
            <Markdown text={said.text} />
          </div>
        )}
        {working && <Next next={job.next ?? []} />}
      </div>
    </Message>
  );
}

// Done: one quiet line that shows the prototype on the board.
function Done({
  job,
  page,
}: Readonly<{ job: NonNullable<Said["job"]>; page: ExplorationPage }>) {
  const t = useTranslation().t;
  const member = memberOf("explorer");
  const show = useShowOnBoard();
  const thing = prototypeThing(page, job.prototype);
  return (
    <QuietLine
      face={<KoboldHead size={18} hat={member.hat} color={member.color} />}
      name={member.name}
      color={member.color}
      onPress={
        thing
          ? () => {
              show(thing);
            }
          : undefined
      }
    >
      {headlineOf(job, "done", t)}
      {job.seconds != null && (
        <span className="tabular-nums"> · {timeOf(job.seconds, t)}</span>
      )}
    </QuietLine>
  );
}

// What Doodle does now.
function Doing({ doing }: Readonly<{ doing: VersionRun["doing"] }>) {
  const t = useTranslation().t;
  return (
    <p className="text-muted-foreground">
      {doing ? t(`explore.doing.${doing}`) : t("explore.tinker.starting")}
    </p>
  );
}

// The changes next in line, asked while Doodle works.
function Next({ next }: Readonly<{ next: string[] }>) {
  const t = useTranslation().t;
  if (next.length === 0) return null;
  return (
    <p className="border-t border-line-soft pt-1 text-muted-foreground">
      <span className="font-medium">{t("explore.tinker.next")}</span>{" "}
      {next.join(" · ")}
    </p>
  );
}

// How the message looks once Doodle is done: green when it went well, a
// warm tint when it did not (its own tint while it works).
const TINTS: Record<JobNow, string> = {
  working: "",
  done: "",
  down: "border-solving bg-solving",
  failed: "border-solving bg-solving",
  stopped: "border-solving bg-solving",
};

// The time it took, or a clock while it works.
function Clock({
  job,
  now,
}: Readonly<{ job: NonNullable<Said["job"]>; now: JobNow }>) {
  const t = useTranslation().t;
  const at = useNow();
  const seconds = clockOf(job, now, at);
  if (seconds === null) return null;
  return (
    <span className="ml-auto text-[11px] font-semibold text-muted-foreground tabular-nums">
      {timeOf(seconds, t)}
    </span>
  );
}
