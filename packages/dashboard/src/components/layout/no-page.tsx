import { CompassIcon, House } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";

import { Button } from "@/components/ui/button";
import { CARD } from "@/components/page-bits";

// An address no page has, the page of an extension that is removed, or a
// thing that is gone (an exploration, a persona): one line with the address
// and a way back to Home.
export function NoPage({
  why = "link",
}: Readonly<{ why?: "extension" | "link" }>) {
  const t = useTranslation().t;
  const { pathname } = useLocation();
  return (
    <div
      className={`${CARD} mx-auto mt-10 flex max-w-xl flex-col items-center gap-3 px-7 py-12 text-center`}
    >
      <CompassIcon aria-hidden className="size-8 text-muted-foreground" />
      <h1 className="text-base font-semibold break-all">
        {t("shell.noPage.title", { address: pathname })}
      </h1>
      <p className="text-[14.5px] text-foreground-2">
        {t(`shell.noPage.${why}`)}
      </p>
      <Button asChild size="pill" className="mt-2">
        <Link to="/">
          <House aria-hidden />
          {t("shell.noPage.home")}
        </Link>
      </Button>
    </div>
  );
}
