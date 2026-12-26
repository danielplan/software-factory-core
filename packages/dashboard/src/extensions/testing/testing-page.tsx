// Testing: the field to plan a run (ask-box.tsx), the tests so far, newest
// first, each with who went in, how its moments went and what it found, and
// what other extensions show of the people below (the personas). A test's
// own page is /testing/<test> (test-run.tsx); /testing/persona/<id> is this
// page with that persona open.

import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useRead } from "@/api/query";
import { testsSchema } from "@/api/schemas/testing";
import type { TestRow } from "@/api/client";
import { PersonaFace } from "@/components/kobold-face";
import { ProblemBox } from "@/components/layout/problem-box";
import { CARD, Head } from "@/components/page-bits";
import { useLocale } from "@/i18n/use-t";
import type { SectionProps } from "@/lib/page-module";
import { testingPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { AskBox } from "./ask-box";
import { lineOf } from "./test-line";
import { TestRun } from "./test-run";
import { Counts, MomentBars, StatusIcon } from "./test-bits";
import { usePlan } from "./use-plan";

type Sections = React.ComponentType<SectionProps>[];

export function TestingPage({
  open,
  sections,
}: Readonly<{ open: string | null; sections: Sections }>) {
  const [first = "", second] = (open ?? "").split("/");
  if (first && first !== "persona")
    return <TestRun id={decodeURIComponent(first)} />;
  return <Testing persona={second ?? null} sections={sections} />;
}

function Testing({
  persona,
  sections,
}: Readonly<{ persona: string | null; sections: Sections }>) {
  const t = useTranslation().t;
  const go = useNavigate();
  const [search, setSearch] = useSearchParams();
  const { data, problem } = useRead("/api/kobble/testing", testsSchema);
  const planning = usePlan();
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const who = picked ?? search.get("with");
  const person = data?.personas.find((one) => one.id === who) ?? null;
  const testWith = (id: string) => {
    setPicked(id);
    planning.cancel();
    void go(testingPath());
    requestAnimationFrame(() => input.current?.focus());
  };
  const testsOf = (id: string) => (
    <TheirTests tests={data?.tests ?? []} persona={id} />
  );
  return (
    <>
      <Head title={t("shell.pages.testing")} />
      {problem && <ProblemBox title={t("testing.cannotRead")} text={problem} />}
      {data && (
        <>
          <AskBox
            planning={planning}
            who={person}
            onNobody={() => {
              setPicked(null);
              setSearch({});
            }}
            none={data.personas.length === 0}
            asked={search.get("question") ?? ""}
            inputRef={input}
          />
          {data.tests.length > 0 && <Tests tests={data.tests} />}
          {sections.map((Section, at) => (
            <Section
              key={at}
              open={persona}
              close={() => {
                void go(testingPath());
              }}
              testsOf={testsOf}
              testWith={testWith}
            />
          ))}
        </>
      )}
    </>
  );
}

function Tests({ tests }: Readonly<{ tests: TestRow[] }>) {
  const t = useTranslation().t;
  return (
    <>
      <h2 className="mt-6 mb-3 text-[15px] font-semibold">
        {t("testing.tests")}
      </h2>
      <nav aria-label={t("testing.tests")} className="grid gap-3">
        {tests.map((test) => (
          <TestCard key={test.id} test={test} />
        ))}
      </nav>
    </>
  );
}

function TestCard({ test }: Readonly<{ test: TestRow }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const going = test.status === "queued" || test.status === "running";
  const found = test.counts.bug + test.counts.idea + test.counts.question;
  return (
    <Link
      to={testingPath({ test: test.id })}
      className={cn(
        CARD,
        "group flex flex-wrap items-center gap-4 px-5 py-4 transition-shadow hover:shadow-md",
      )}
    >
      <span className="flex flex-none -space-x-3">
        {test.people.map((one) => (
          <PersonaFace key={one.id} face={one.face} size={44} />
        ))}
      </span>
      <span className="grid min-w-0 flex-[1_1_200px] gap-0.5">
        <span className="line-clamp-2 font-semibold break-words group-hover:underline">
          {test.title}
        </span>
        <span
          aria-live={going ? "polite" : undefined}
          className={cn(
            "flex items-center gap-1.5 text-[12.5px]",
            going ? "font-medium text-blue" : "text-muted-foreground",
          )}
        >
          {going && <StatusIcon status={test.status} size={12} />}
          <span className="line-clamp-2 min-w-0 break-words">
            {lineOf(test, t, locale)}
          </span>
        </span>
      </span>
      <MomentBars moments={test.moments} />
      {test.status === "done" && found === 0 ? (
        <span className="text-[12.5px] text-muted-foreground">
          {t("testing.row.nothing")}
        </span>
      ) : (
        <Counts test={test} />
      )}
    </Link>
  );
}

// A persona's tests, in their panel.
function TheirTests({
  tests,
  persona,
}: Readonly<{ tests: TestRow[]; persona: string }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const theirs = tests.filter((test) =>
    test.people.some((one) => one.id === persona),
  );
  return (
    <>
      {theirs.length === 0 && (
        <p className="text-[13px] text-muted-foreground">{t("testing.none")}</p>
      )}
      {theirs.map((test) => (
        <Link
          key={test.id}
          to={testingPath({ test: test.id })}
          className="grid min-w-0 gap-0.5 rounded-lg border border-border-soft px-3 py-2.5 hover:bg-surface"
        >
          <span className="font-medium break-words">{test.title}</span>
          <span className="text-[12.5px] break-words text-muted-foreground">
            {lineOf(test, t, locale)}
          </span>
        </Link>
      ))}
    </>
  );
}
