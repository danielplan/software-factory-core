// What Sieve's try-out shows in an opened signal, beside the people's own
// words (which stay as they were): that it waits or is at work, or one of
// three results, each its own look (Seen, Not seen, Could not try), and the
// other bugs Sieve found on the way, each added as a signal only when the
// team says so.

import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { TryOutHintPill } from "./try-out-hint";
import { TryOutNotSeen } from "./try-out-not-seen";
import { TryOutOthers } from "./try-out-others";
import { TryOutSeen } from "./try-out-seen";
import type { ThingActing } from "./use-thing-act";

export function TryOutResult({
  group,
  acting,
}: Readonly<{ group: SortGroup; acting: ThingActing }>) {
  const { t, i18n } = useTranslation();
  const tryOut = group.tryOut;
  if (!tryOut) return null;
  const over = tryOut.state !== "waiting" && tryOut.state !== "running";
  return (
    <section
      aria-label={t("signals.sieve.tryOut.heading")}
      className="mt-1 grid gap-2 rounded-[12px] border border-line-soft px-[14px] py-3"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h3 className="m-0 text-[12px] font-semibold text-label">
          {t("signals.sieve.tryOut.heading")}
        </h3>
        <TryOutHintPill tryOut={tryOut} />
        {over && (
          <span className="text-[12px] text-muted-foreground">
            {t("signals.sieve.tryOut.at", {
              when: new Date(tryOut.at).toLocaleDateString(i18n.language, {
                day: "numeric",
                month: "short",
              }),
            })}
          </span>
        )}
      </div>
      {tryOut.state === "waiting" && (
        <p className="m-0 text-[13px] text-muted-foreground">
          {t("signals.sieve.tryOut.waiting")}
        </p>
      )}
      {tryOut.state === "running" && (
        <p className="m-0 text-[13px] text-muted-foreground">
          {t("signals.sieve.tryOut.running")}
        </p>
      )}
      {tryOut.state === "seen" && (
        <TryOutSeen group={group.id} tryOut={tryOut} />
      )}
      {tryOut.state === "not-seen" && <TryOutNotSeen tryOut={tryOut} />}
      {tryOut.state === "could-not" && (
        <>
          <b className="text-[13px] font-semibold">
            {t("signals.sieve.tryOut.couldNotTitle")}
          </b>
          <p className="m-0 text-[13px] break-words whitespace-pre-line">
            {tryOut.why}
          </p>
          <p className="m-0 text-[13px] text-muted-foreground">
            {t("signals.sieve.tryOut.couldNotNote")}
          </p>
        </>
      )}
      {over && <TryOutOthers others={tryOut.others} acting={acting} />}
    </section>
  );
}
