import { Laptop } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";
import { Button } from "@/components/ui/button";

import { Step } from "../step";

// Everything on this computer: one step, nothing to sign in to. The add-on
// makes the code's home beside the project and keeps the cards in the
// factory's records.
export function LocalSteps({
  onDone,
}: Readonly<{ onDone: (message: string) => void }>) {
  const t = useTranslation().t;
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <section className="grid gap-5 rounded-xl bg-card p-6 shadow-soft">
      <ol className="grid gap-5">
        <Step n={1} title={t("connect.local.step")} done={false}>
          <p className="text-[13px] text-muted-foreground">
            {t("connect.local.about")}
          </p>
          <Button
            className="h-9 justify-self-start px-3 text-[13px]"
            onClick={() =>
              post<{ message: string }>("/api/add-ons/local/connect", {}).then(
                (answer) => {
                  onDone(answer.message);
                },
                (error: unknown) => {
                  setProblem(messageOf(error));
                },
              )
            }
          >
            <Laptop aria-hidden />
            {t("connect.local.keep")}
          </Button>
        </Step>
      </ol>
      {problem && <ProblemBox title={t("connect.didNotWork")} text={problem} />}
    </section>
  );
}
