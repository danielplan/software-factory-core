// Personas on the Testing page: the made-up people who stand for the app's
// customers, a card each, with New persona (the support kobold adds one with
// the team). A card opens the persona in a panel at the side.

import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useRead } from "@/api/query";
import { personasSchema } from "@/api/schemas/personas";
import { PersonaFace } from "@/components/kobold-face";
import { ProblemBox } from "@/components/layout/problem-box";
import { CARD } from "@/components/page-bits";
import { askSupport } from "@/lib/ask-support";
import type { SectionProps } from "@/lib/page-module";
import { personaPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { PersonaPanel } from "./persona-panel";

export function People({ open, close, testsOf, testWith }: SectionProps) {
  const t = useTranslation().t;
  const { data, problem } = useRead("/api/kobble/personas", personasSchema);
  return (
    <section aria-labelledby="personas-title" className="mt-6 grid gap-3">
      <h2 id="personas-title" className="text-[15px] font-semibold">
        {t("personas.title")}
      </h2>
      {problem && (
        <ProblemBox title={t("personas.cannotRead")} text={problem} />
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
        {data?.personas.map((persona) => (
          <Link
            key={persona.id}
            to={personaPath(persona.id)}
            className={cn(
              CARD,
              "flex items-center gap-3 px-4 py-3 transition-shadow hover:shadow-md",
            )}
          >
            <PersonaFace face={persona.face} size={44} />
            <span className="grid min-w-0 gap-0.5">
              <span className="truncate font-semibold">{persona.name}</span>
              <span className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">
                {persona.place}
              </span>
            </span>
          </Link>
        ))}
        <button
          type="button"
          onClick={() => {
            askSupport(t("personas.askNew"));
          }}
          className="flex min-h-[68px] items-center gap-3 rounded-xl border border-dashed border-border px-4 py-3 text-left text-muted-foreground hover:bg-card hover:text-foreground"
        >
          <span className="grid size-11 flex-none place-items-center">
            <Plus aria-hidden className="size-5" />
          </span>
          <span className="font-medium">{t("personas.newPersona")}</span>
        </button>
      </div>
      {open && (
        <PersonaPanel
          id={decodeURIComponent(open)}
          close={close}
          testsOf={testsOf}
          testWith={testWith}
        />
      )}
    </section>
  );
}
