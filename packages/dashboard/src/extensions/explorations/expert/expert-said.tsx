// What the Expert said in the chat, in its violet frame (expert-member.tsx):
// its box, when somebody asked and nothing is to be decided. Its questions
// are Doodle's to ask (ask-widget.tsx). Explorations of before still show
// what it said then (points, answers, its question before a drawing, what it
// found as a plan was sent), with no buttons.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Markdown } from "@/components/markdown";

import type { Point } from "./expert-face";
import { Member } from "./expert-member";
import { EXPERT_BOX, NoteWords } from "./expert-note";
import { QuestionSaid } from "./expert-question";
import { holeOf } from "./hole";
import { AskedLine } from "./point-notes";
import { OldBasis } from "./point-parts";
import { Preview } from "./point-preview";
import { pointAnchor } from "./points";
import { Work } from "./point-work";
import { Why } from "./why";

type Said = ExplorationPage["talk"]["messages"][number];

export function ExpertSaid({ said }: Readonly<{ said: Said }>) {
  if (said.note)
    return (
      <div className={`${EXPERT_BOX} max-w-[464px] motion-safe:animate-rise`}>
        <NoteWords note={said.note} />
      </div>
    );
  if (said.point) return <PointSaid said={said} point={said.point} />;
  if (said.question) return <QuestionSaid said={said} />;
  return <Answer said={said} />;
}

// An older point: its title, what happens and what it would do, and why.
function PointSaid({ said, point }: Readonly<{ said: Said; point: Point }>) {
  const t = useTranslation().t;
  const [why, setWhy] = useState(false);
  const { hole, more } = holeOf(said.text);
  return (
    <Member anchor={pointAnchor(point.id)}>
      {point.title && <p className="font-medium">{point.title}</p>}
      <p>
        {hole} {point.change ?? point.todo}
      </p>
      <Work point={point} />
      {point.state === "kept" && (
        <p className="text-[12.5px] text-muted-foreground">
          {t("expert.leftLine")}
          {point.reason && ` ${point.reason}`}
        </p>
      )}
      {why && (
        <div className="grid gap-2 border-t border-[#6d4ad8]/15 pt-2">
          <AskedLine asked={point.asked} />
          <Why text={[more, point.why].filter(Boolean).join(" ")} />
          {point.preview && <Preview preview={point.preview} />}
          <OldBasis point={point} />
        </div>
      )}
      <button
        type="button"
        aria-expanded={why}
        className="w-fit text-[12px] font-medium text-[#6d4ad8]"
        onClick={() => {
          setWhy((now) => !now);
        }}
      >
        {why ? t("expert.less") : t("expert.why")}
      </button>
    </Member>
  );
}

// Its answer when asked, of before, or what it found as a plan was sent.
function Answer({ said }: Readonly<{ said: Said }>) {
  const t = useTranslation().t;
  const { reply } = said;
  return (
    <Member>
      {reply && (
        <p className="border-l-2 border-border pl-2 text-[12px] text-muted-foreground">
          {reply.quote}
        </p>
      )}
      <div className="text-foreground">
        <Markdown
          text={
            said.sending?.failed ? t("explore.sending.cannotRead") : said.text
          }
        />
      </div>
    </Member>
  );
}
