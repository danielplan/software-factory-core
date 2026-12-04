// Tinker's message in the exploration's chat: its face and name, what it is
// on (making or changing a prototype) with a running clock while it works,
// what it does now and the changes next in line; once it is done, the same
// message says so in a calm green, with its last words and the time it
// took, or plainly, in a warm tint, that it could not.

import { useTranslation } from "react-i18next";

import type { ExplorationPage, VersionRun } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Message } from "@/components/ui/message";
import { Markdown } from "@/components/markdown";
import { memberOf } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

import { useNow } from "./board/prototype-making";
import { MemberAvatar } from "./member-avatar";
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
  runs,
}: Readonly<{ said: Said; runs: ExplorationPage["runs"] }>) {
  const t = useTranslation().t;
  const member = memberOf("maker");
  const { job } = said;
  if (!job) return null;
  const run = runs.find((one) => one.version === job.prototype);
  const now = jobNow(job, run);
  const working = now === "working";
  return (
    <Message className="max-w-[94%] text-[12.5px]">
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

// What Tinker does now.
function Doing({ doing }: Readonly<{ doing: VersionRun["doing"] }>) {
  const t = useTranslation().t;
  return (
    <p className="text-muted-foreground">
      {doing ? t(`explore.doing.${doing}`) : t("explore.tinker.starting")}
    </p>
  );
}

// The changes next in line, asked while Tinker works.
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

// How the message looks once Tinker is done: green when it went well, a
// warm tint when it did not (its own tint while it works).
const TINTS: Record<JobNow, string> = {
  working: "",
  done: "border-solved bg-solved",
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
