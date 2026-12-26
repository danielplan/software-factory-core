import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Markdown } from "@/components/markdown";

// The story's first paragraph, and the rest on Show the whole story.
export function Story({ text }: Readonly<{ text: string }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const parts = text.trim().split(/\n\s*\n/);
  const more = parts.length > 1;
  return (
    <div className="mt-1.5 grid max-w-[640px] justify-items-start gap-1 text-foreground-2">
      <Markdown text={open ? text : (parts[0] ?? "")} />
      {more && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
          className="text-[13px] font-semibold text-blue"
        >
          {open ? t("testing.run.less") : t("testing.run.more")}
        </button>
      )}
    </div>
  );
}
