// A persona in a panel at the side: who they are, Test with and Change,
// their tests, and the signals from real customers like them.

import { Pencil, Send, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { z } from "zod";

import { useRead } from "@/api/query";
import { personaPageSchema } from "@/api/schemas/personas";
import { PersonaFace } from "@/components/kobold-face";
import { ProblemBox } from "@/components/layout/problem-box";
import { Markdown } from "@/components/markdown";
import { CARD } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { askSupport } from "@/lib/ask-support";
import type { SectionProps } from "@/lib/page-module";
import { originWords } from "@/lib/signals-view";

import { SignalLine } from "./signal-line";

type PersonaPage = z.infer<typeof personaPageSchema>;

type PanelProps = Readonly<
  { id: string } & Pick<SectionProps, "close" | "testsOf" | "testWith">
>;

export function PersonaPanel({ id, close, testsOf, testWith }: PanelProps) {
  const t = useTranslation().t;
  const { data, problem, missing } = useRead(
    `/api/kobble/persona?id=${encodeURIComponent(id)}`,
    personaPageSchema,
  );
  const persona = data?.persona;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-0 right-0 left-auto flex h-full w-[460px] max-w-full translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-card p-0 data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-100 sm:max-w-full"
      >
        <header className="flex flex-none items-center gap-2 border-b border-border-soft px-5 py-3">
          <span className="flex-1 text-[13px] text-muted-foreground">
            {t("personas.one")}
          </span>
          <DialogClose asChild>
            <button
              type="button"
              aria-label={t("personas.close")}
              className="grid size-7 place-items-center rounded-md hover:bg-accent"
            >
              <X aria-hidden className="size-4" />
            </button>
          </DialogClose>
        </header>
        <div className="grid min-h-0 content-start gap-5 overflow-y-auto px-5 py-5">
          <DialogTitle className={persona ? "sr-only" : "text-[17px]"}>
            {persona?.name ?? (missing ? t("personas.gone") : "…")}
          </DialogTitle>
          {problem && (
            <ProblemBox title={t("personas.oneCannotRead")} text={problem} />
          )}
          {data && (
            <Body
              page={data}
              close={close}
              testsOf={testsOf}
              testWith={testWith}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Body({
  page,
  close,
  testsOf,
  testWith,
}: Readonly<
  { page: PersonaPage } & Pick<SectionProps, "close" | "testsOf" | "testWith">
>) {
  const t = useTranslation().t;
  const { persona } = page;
  const customers = page.signals.filter((signal) => signal.source !== "test");
  return (
    <>
      <Who persona={persona} />
      <div className="flex flex-wrap gap-2">
        <Button
          size="pill"
          onClick={() => {
            testWith(persona.id);
          }}
        >
          <Send aria-hidden className="size-[15px]" />
          {t("personas.testWith", { name: persona.name })}
        </Button>
        <Button
          variant="ring"
          size="pill"
          onClick={() => {
            close();
            askSupport(t("personas.askChange", { name: persona.name }));
          }}
        >
          <Pencil aria-hidden className="size-[15px]" />
          {t("personas.change")}
        </Button>
      </div>
      <section className="grid gap-2">
        <h3 className="text-[13px] font-semibold">
          {t("personas.theirTests")}
        </h3>
        {testsOf(persona.id)}
      </section>
      {customers.length > 0 && (
        <section className="grid gap-2">
          <h3 className="text-[13px] font-semibold">
            {t("personas.fromCustomers")}
          </h3>
          <div className={CARD}>
            {customers.map((signal) => (
              <SignalLine key={signal.id} signal={signal} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function Who({ persona }: Readonly<{ persona: PersonaPage["persona"] }>) {
  const t = useTranslation().t;
  return (
    <>
      <div className="flex items-center gap-4">
        <PersonaFace face={persona.face} size={64} />
        <div className="grid min-w-0 gap-0.5">
          <p className="text-[17px] font-semibold break-words">
            {persona.name}
          </p>
          <p className="text-[12.5px] break-words text-muted-foreground">
            {[persona.place, originWords(persona.origin, t).toLowerCase()]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      </div>
      {persona.about && (
        <div className="text-[13.5px] break-words">
          <Markdown text={persona.about} />
        </div>
      )}
    </>
  );
}
