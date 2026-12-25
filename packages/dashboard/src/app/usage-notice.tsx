import { LineChart, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { post } from "@/api/client";
import { queryClient, useRead } from "@/api/query";
import { usageNoticeSchema } from "@/api/schemas/setup";
import { Button } from "@/components/ui/button";
import { tabPath } from "@/lib/settings-tabs";

const PATH = "/api/setup/usage-notice";

// One line while the usage log is on only because nothing was chosen: what it
// writes down and where to switch it. Closed once, it stays away on this
// computer (the server keeps that).
export function UsageNotice() {
  const t = useTranslation().t;
  const due = useRead(PATH, usageNoticeSchema).data?.show;
  const [closed, setClosed] = useState(false);
  if (!due || closed) return null;
  const close = () => {
    setClosed(true);
    post(PATH).then(
      () => queryClient.invalidateQueries({ queryKey: [PATH] }),
      () => {
        // Not kept: the line is there again, to be closed again.
        setClosed(false);
      },
    );
  };
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-xl bg-card py-2 pr-2 pl-4 text-[13px] shadow-card"
    >
      <LineChart
        aria-hidden
        className="size-4 flex-none text-muted-foreground"
      />
      <p className="min-w-0 flex-1">
        {t("shell.usageNotice.text")}{" "}
        <Link
          to={tabPath("Advanced")}
          className="font-medium underline underline-offset-2"
        >
          {t("shell.usageNotice.setting")}
        </Link>
      </p>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("shell.usageNotice.close")}
        onClick={close}
      >
        <X aria-hidden />
      </Button>
    </div>
  );
}
