// The notes changed in the team's own words.

import { LoaderCircle } from "lucide-react";
import { useState, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useAction } from "./actions";

export function ChangeLine() {
  const t = useTranslation().t;
  const [line, setLine] = useState("");
  const action = useAction();
  const send = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!line.trim()) return;
    action.ask("/api/releases/change", { line: line.trim() }, () => {
      setLine("");
    });
  };
  return (
    <form className="grid gap-1.5" onSubmit={send}>
      <div className="flex flex-wrap gap-2">
        <Input
          value={line}
          aria-label={t("releases.changeLabel")}
          placeholder={t("releases.changePlaceholder")}
          className="min-w-0 flex-1 basis-56"
          onChange={(event) => {
            setLine(event.target.value);
          }}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          disabled={action.working || !line.trim()}
        >
          {action.working && (
            <LoaderCircle aria-hidden className="animate-spin" />
          )}
          {t("releases.changeIt")}
        </Button>
      </div>
      {action.said && (
        <p role="alert" className="text-xs text-destructive">
          {action.said}
        </p>
      )}
    </form>
  );
}
