// The line under a test's title: the answer to its question, what it is
// doing now, why it stopped, or when and how many days.

import type { TFunction } from "i18next";

import type { TestRow } from "@/api/client";
import { momentIn } from "@/i18n/format";
import type { useLocale } from "@/i18n/use-t";
import { testWords } from "@/lib/signals-view";

export function lineOf(
  test: TestRow,
  t: TFunction,
  locale: ReturnType<typeof useLocale>,
): string {
  if (test.status === "queued" || test.status === "running")
    return testWords(test, t);
  if (test.status === "failed")
    return t("testing.row.stopped", {
      why: test.problem ?? t("testing.row.noReason"),
    });
  if (test.question) return test.answer ?? t("testing.row.noAnswer");
  const when = test.started ?? test.ended;
  return [
    when ? momentIn(locale, when) : null,
    t("testing.row.days", { count: test.days }),
    test.on === "main" ? t("testing.row.onMain") : t("testing.row.onPrototype"),
  ]
    .filter(Boolean)
    .join(", ");
}
