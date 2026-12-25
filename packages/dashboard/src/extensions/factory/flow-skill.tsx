// What an agent's step is made of, in the step panel of "How it builds": the
// skill it follows with all its pages to read (the files as they ship), and
// the tools it has.

import { BookOpen } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useRead } from "@/api/query";
import { skillTextSchema } from "@/api/schemas/flow";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

const FIRST = "SKILL.md";

export function SkillBox({
  name,
  page,
}: Readonly<{ name: string; page: string | null }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState<string | null>(null);
  const { data } = useRead(
    `/api/kobble/factory/skill?name=${name}`,
    skillTextSchema,
  );
  const pages = data ? [{ name: FIRST, text: data.text }, ...data.pages] : [];
  const read = pages.find((one) => one.name === open);
  return (
    <section className="grid gap-1.5 rounded-xl bg-wash px-3 py-2.5">
      <p className="flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-wash-foreground">
        <BookOpen aria-hidden className="size-3.5" />
        {name}
      </p>
      <p className="text-xs text-muted-foreground">
        {t("factory.flow.skillAbout")}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {pages.map((one) => (
          <button
            key={one.name}
            type="button"
            aria-expanded={open === one.name}
            onClick={() => {
              setOpen((was) => (was === one.name ? null : one.name));
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg bg-card px-2 py-1 font-mono text-[11.5px] hover:bg-ground",
              open === one.name && "ring-1 ring-wash-foreground",
            )}
          >
            {one.name}
            {one.name === (page ?? FIRST) && (
              <span className="rounded-full bg-wash px-1.5 font-sans text-[10.5px] text-wash-foreground">
                {t("factory.flow.readHere")}
              </span>
            )}
          </button>
        ))}
      </div>
      {read && (
        <div className="grid gap-2 rounded-lg bg-card px-3 py-2.5 text-[12.5px]">
          <Markdown text={read.text} />
        </div>
      )}
    </section>
  );
}

const TOOLS = ["files", "app", "wait", "note", "ask", "done"] as const;

export function Tools() {
  const t = useTranslation().t;
  return (
    <section className="grid gap-1.5">
      <h4 className="text-xs font-semibold text-muted-foreground">
        {t("factory.flow.tools.title")}
      </h4>
      <ul className="flex flex-wrap gap-1.5">
        {TOOLS.map((one) => (
          <li
            key={one}
            className="rounded-full bg-ground px-2 py-0.5 text-[11.5px]"
          >
            {t(`factory.flow.tools.${one}`)}
          </li>
        ))}
      </ul>
    </section>
  );
}
