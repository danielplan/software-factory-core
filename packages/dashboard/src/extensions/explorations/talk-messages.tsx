// What was said in the exploration's group chat, the newest in view: the
// kobold's words as plain text, the person's in a soft bubble, Tinker's and
// the Expert's as their own members (tinker-said.tsx, expert-said.tsx); the
// kobold's reply while it writes, with what it is doing, and why it could
// not answer; "Expert is thinking…" while the Expert looks. What Tinker
// said while the kobold answers comes after the reply.

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { stopWords } from "@/i18n/server-texts";

import { ExpertSaid } from "./expert/expert-said";
import { ExpertThinking } from "./expert/expert-thinking";
import { ProposedRules } from "./expert/house-rules";
import { endsWithStep, Said } from "./said";
import { TinkerSaid } from "./tinker-said";
import { useDoing } from "./use-doing";

export function Messages({
  page,
  refused,
}: Readonly<{ page: ExplorationPage; refused: string | null }>) {
  const { talk } = page;
  // The newest words are in view: at the end when it opens, and again when
  // something is said or the kobold writes.
  const end = useRef<HTMLDivElement>(null);
  const said = talk.messages.length + talk.after.length;
  const writing = talk.writing?.length ?? 0;
  const thinking = page.expert.thinking;
  useEffect(() => {
    const box = end.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [said, writing, thinking]);
  return (
    <div
      ref={end}
      className="flex flex-1 flex-col gap-4 overflow-auto px-4 py-4 text-[12.5px] leading-relaxed"
    >
      {talk.messages.map((message, at) => (
        <Message key={at} message={message} page={page} />
      ))}
      {talk.writing !== null && <Writing talk={talk} />}
      {talk.after.map((message, at) => (
        <Message key={`after-${String(at)}`} message={message} page={page} />
      ))}
      {thinking && <ExpertThinking />}
      <ProposedRules rules={page.rules} />
      {(talk.problem ?? refused) && (
        <Problem problem={talk.problem} refused={refused} />
      )}
    </div>
  );
}

// One message of the group chat: Doodle's words as plain text, the
// person's in a soft bubble, Tinker's and the Expert's as their own
// members.
function Message({
  message,
  page,
}: Readonly<{
  message: ExplorationPage["talk"]["messages"][number];
  page: ExplorationPage;
}>) {
  if (message.from === "tinker")
    return <TinkerSaid said={message} runs={page.runs} />;
  if (message.from === "expert")
    return <ExpertSaid id={page.exploration.id} said={message} />;
  if (message.from === "kobold")
    return (
      <div className="max-w-[94%] self-start">
        <Said text={message.text} />
      </div>
    );
  return (
    <div className="max-w-[85%] self-end rounded-xl rounded-br-md bg-wash px-3 py-1.5 text-foreground">
      <Markdown text={message.text} />
    </div>
  );
}

// Why the kobold could not answer, in the language shown, or why what the
// person did was refused.
function Problem({
  problem,
  refused,
}: Readonly<{ problem: string | null; refused: string | null }>) {
  const t = useTranslation().t;
  const words = problem
    ? stopWords(problem, t)
    : { reason: refused ?? "", how: "" };
  return (
    <p role="alert" className="text-xs text-destructive">
      {problem
        ? [words.reason, words.how].filter(Boolean).join(". ") + "."
        : words.reason}
    </p>
  );
}

// The kobold's answer while it writes, or what it is doing before it does.
function Writing({ talk }: Readonly<{ talk: ExplorationPage["talk"] }>) {
  const doing = useDoing(talk);
  const line = (
    <p className="flex items-center gap-2 self-start text-[12.5px] [overflow-wrap:anywhere] text-muted-foreground">
      <span className="size-1.5 flex-none rounded-full bg-blue motion-safe:animate-breathe" />
      {doing.line}
    </p>
  );
  if (!talk.writing) return line;
  // Its words so far, with the steps it took; after a step, what it does now.
  return (
    <div className="grid max-w-[94%] gap-2 self-start">
      <div className="text-muted-foreground">
        <Said text={talk.writing} />
      </div>
      {endsWithStep(talk.writing) && line}
    </div>
  );
}
