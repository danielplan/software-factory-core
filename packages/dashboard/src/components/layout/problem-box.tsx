import { CircleAlert, TriangleAlert } from "lucide-react";

import { Markdown } from "@/components/markdown";

// Something that went wrong, in plain words, in a soft red card (a warning,
// something that works but may not as meant, in a soft amber one); a link in
// it ([Settings](/settings)) leads to where it is put right.
export function ProblemBox({
  title,
  text,
  warning = false,
}: Readonly<{ title: string; text?: string; warning?: boolean }>) {
  const Icon = warning ? TriangleAlert : CircleAlert;
  return (
    <div
      role="alert"
      className={
        warning
          ? "flex gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-[13px]"
          : "flex gap-3 rounded-xl border border-destructive/20 bg-destructive/[0.07] px-4 py-3 text-[13px]"
      }
    >
      <Icon
        className={`mt-0.5 size-4 flex-none ${warning ? "text-warning" : "text-destructive"}`}
        aria-hidden
      />
      <div className="grid gap-0.5">
        <p
          className={`font-medium ${warning ? "text-foreground" : "text-destructive"}`}
        >
          {title}
        </p>
        {text && (
          <div className="text-foreground/80 [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2">
            <Markdown text={text} inline />
          </div>
        )}
      </div>
    </div>
  );
}
