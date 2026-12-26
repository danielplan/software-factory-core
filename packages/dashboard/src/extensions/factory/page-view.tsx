// The card's one page, as whoever tried it wrote it: its words and pictures
// (tap to see a picture large), then what is not proven and what is, each line
// opening what is written under it.

import { ChevronRight, CircleCheck, CircleQuestionMark } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { CardPanel } from "@/api/schemas/factory";
import { Markdown } from "@/components/markdown";
import { BrowserOnly } from "./browser-only";
import { cn } from "@/lib/utils";

type Page = NonNullable<CardPanel["page"]>;

export function PageView({ page }: Readonly<{ page: Page }>) {
  const t = useTranslation().t;
  const open = page.lines.filter((line) => !line.ok);
  const proven = page.lines.filter((line) => line.ok);
  return (
    <div className="grid grid-cols-1 gap-4 text-[13px] break-words">
      {page.browserOnly && <BrowserOnly why={page.browserOnly} />}
      {page.intro && <Markdown text={page.intro} pictures />}
      <Lines title={t("factory.review.openTitle")} lines={open} />
      <Lines title={t("factory.review.provenTitle")} lines={proven} />
      {page.after && <Markdown text={page.after} pictures />}
    </div>
  );
}

function Lines({
  title,
  lines,
}: Readonly<{ title: string; lines: Page["lines"] }>) {
  if (lines.length === 0) return null;
  return (
    <section aria-label={title} className="grid grid-cols-1 gap-1.5">
      <h3 className="text-[13px] font-semibold">{title}</h3>
      <ul className="grid grid-cols-1 gap-1">
        {lines.map((line, at) => (
          <li key={`${String(at)}-${line.text}`}>
            <Line line={line} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Line({ line }: Readonly<{ line: Page["lines"][number] }>) {
  const Icon = line.ok ? CircleCheck : CircleQuestionMark;
  const words = (
    <>
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-4 flex-none",
          line.ok ? "text-success" : "text-warning",
        )}
      />
      <span className="flex-1">
        <Markdown text={line.text} inline />
      </span>
    </>
  );
  if (!line.body) return <p className="flex items-start gap-2">{words}</p>;
  return (
    <details className="group grid grid-cols-1 gap-1.5">
      <summary className="flex cursor-pointer list-none items-start gap-2">
        {words}
        <ChevronRight
          aria-hidden
          className="mt-0.5 size-4 flex-none text-muted-foreground transition-transform group-open:rotate-90"
        />
      </summary>
      <div className="pl-6 text-muted-foreground">
        <Markdown text={line.body} pictures />
      </div>
    </details>
  );
}
