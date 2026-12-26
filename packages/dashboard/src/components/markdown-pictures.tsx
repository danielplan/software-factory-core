// What a card's text shows besides words (the Markdown piece's `pictures`):
// a picture, with a few words where it cannot be found, and a Mermaid diagram
// drawn instead of its code, in the app's look (lib/diagram.ts).

import { type ReactNode, isValidElement, useState } from "react";
import { useTranslation } from "react-i18next";

import { inProject } from "@/api/project";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useDiagram } from "@/lib/diagram";
import { cardPictureSrc, mermaidOf } from "@/lib/card-picture";
import { cn } from "@/lib/utils";

export function CardPicture({
  src,
  alt,
}: Readonly<{ src?: string; alt?: string }>) {
  const t = useTranslation().t;
  const [lost, setLost] = useState(false);
  const address = src ? cardPictureSrc(src) : null;
  if (!address || lost)
    return (
      <span className="block rounded-lg bg-ground px-3 py-2 text-xs text-muted-foreground">
        {t("words.pictureMissing")}
      </span>
    );
  const shown = inProject(address);
  // A phone's picture (the "phone" tool names them) is shown as tall as a
  // phone, never stretched to the width.
  const phone = /-phone-[a-z0-9-]*\.png/.test(src ?? "");
  return (
    <Dialog>
      <DialogTrigger
        type="button"
        aria-label={t("words.pictureEnlarge", { name: alt ?? "" })}
        className="block w-fit max-w-full cursor-zoom-in rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <img
          src={shown}
          alt={alt ?? ""}
          loading="lazy"
          onError={() => {
            setLost(true);
          }}
          className={cn(
            "block h-auto max-w-full rounded-lg border border-line-soft",
            phone ? "max-h-[420px] w-auto" : "max-h-[300px]",
          )}
        />
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="w-auto max-w-[calc(100%-2rem)] border-0 bg-transparent p-0 shadow-none sm:max-w-[calc(100%-4rem)]"
      >
        <DialogTitle className="sr-only">
          {alt || t("words.picture")}
        </DialogTitle>
        <DialogClose className="cursor-zoom-out">
          <img
            src={shown}
            alt={alt ?? ""}
            className={cn(
              "max-h-[calc(100vh-4rem)] rounded-lg bg-card object-contain",
              phone
                ? "w-auto max-w-[calc(100vw-4rem)]"
                : "w-[min(1100px,calc(100vw-4rem))]",
            )}
          />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

function CardDiagram({ text }: Readonly<{ text: string }>) {
  const t = useTranslation().t;
  const { svg, problem } = useDiagram(text);
  if (problem)
    return (
      <>
        <span className="block text-xs text-muted-foreground">
          {t("words.diagramProblem")}
        </span>
        <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 text-[0.92em]">
          {text}
        </pre>
      </>
    );
  if (!svg)
    return <span className="block h-24 animate-pulse rounded-lg bg-ground" />;
  return (
    <div
      role="img"
      aria-label={t("words.diagram")}
      className="grid place-items-center overflow-x-auto rounded-lg bg-ground p-3 [&_svg]:h-auto [&_svg]:max-w-full"
      // Mermaid's strict mode cleans the picture (lib/diagram.ts).
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

// The diagram a code block holds, when it is one in Mermaid.
export function diagramIn(block: ReactNode): ReactNode | null {
  if (!isValidElement<{ className?: string; children?: unknown }>(block))
    return null;
  const { className, children } = block.props;
  const text =
    typeof children === "string" ? mermaidOf(className, children) : null;
  return text === null ? null : <CardDiagram text={text} />;
}
