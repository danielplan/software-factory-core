// The small box a click on a seat opens: what the reviewer looks at (the
// things the person picked on the board, or the whole board) and, if they
// like, what they want to know; no question is needed, it does its usual
// check. For the test user: which prototype a persona tries.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SEATS, type SeatId, targetOf } from "./who";

export function CallBox({
  page,
  seat,
  attached,
  onCall,
  onClose,
}: Readonly<{
  page: ExplorationPage;
  seat: SeatId;
  attached: string[];
  onCall: (on: string | null, asked: string) => Promise<void>;
  onClose: () => void;
}>) {
  const t = useTranslation().t;
  const prototypes = page.board.things.flatMap((one) =>
    one.kind === "prototype" ? [one] : [],
  );
  const choices =
    seat === "test" ? prototypes.map((one) => one.id) : [...attached, null];
  const [on, setOn] = useState<string | null>(choices[0] ?? null);
  const [asked, setAsked] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const name = t(`explore.reviewers.name.${seat}`);
  const go = () =>
    onCall(on, asked).catch((error: unknown) => {
      setProblem(messageOf(error));
    });
  return (
    <div
      role="dialog"
      aria-label={name}
      className="w-80 rounded-2xl border border-border bg-card p-3.5 shadow-card"
    >
      <CallHead seat={seat} name={name} />
      {seat === "test" && prototypes.length === 0 ? (
        <p className="mt-3 text-[12.5px] text-muted-foreground">
          {t("explore.reviewers.testNeedsPrototype")}
        </p>
      ) : (
        <>
          <p className="mt-3 text-[12px] font-medium">
            {t(
              seat === "test"
                ? "explore.reviewers.tryWhich"
                : "explore.reviewers.lookAt",
            )}
          </p>
          <Choices page={page} choices={choices} on={on} onPick={setOn} />
          {seat !== "test" && (
            <textarea
              value={asked}
              onChange={(event) => {
                setAsked(event.target.value);
              }}
              rows={2}
              placeholder={t("explore.reviewers.askOptional")}
              className="mt-3 w-full resize-none rounded-lg border border-border bg-card px-2.5 py-2 text-[13px] outline-none focus:border-ring"
            />
          )}
          {problem && (
            <p className="mt-2 text-[12px] text-destructive">{problem}</p>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              {t("explore.cancel")}
            </Button>
            <Button size="sm" onClick={go}>
              {t(
                seat === "test"
                  ? "explore.reviewers.tryIt"
                  : "explore.reviewers.haveALook",
              )}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

// What it can look at: the things picked on the board and the whole board,
// or the prototypes for the test user.
function Choices({
  page,
  choices,
  on,
  onPick,
}: Readonly<{
  page: ExplorationPage;
  choices: (string | null)[];
  on: string | null;
  onPick: (one: string | null) => void;
}>) {
  const t = useTranslation().t;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {choices.map((one) => (
        <button
          key={one ?? "board"}
          type="button"
          onClick={() => {
            onPick(one);
          }}
          className={cn(
            "max-w-full truncate rounded-full border border-border px-2.5 py-1 text-[12px]",
            on === one && "border-foreground bg-foreground text-background",
          )}
        >
          {one === null
            ? t("explore.reviewers.wholeBoard")
            : (targetOf(page, one) ?? one)}
        </button>
      ))}
    </div>
  );
}

function CallHead({ seat, name }: Readonly<{ seat: SeatId; name: string }>) {
  const t = useTranslation().t;
  return (
    <div className="flex items-center gap-2.5">
      <KoboldHead size={30} hat={SEATS[seat].hat} color={SEATS[seat].color} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">{name}</p>
        <p className="text-[12px] text-muted-foreground">
          {t(`explore.reviewers.about.${seat}`)}
        </p>
      </div>
    </div>
  );
}
