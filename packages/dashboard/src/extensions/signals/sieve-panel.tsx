// The Sieve button's panel, only to read: Sieve's files as a tree (tap one to
// read it in place), its tools as a list, and the last round. It shows the
// real files, never a copy of their words here.

import { FileText, Folder, Wrench } from "lucide-react";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { useRead } from "@/api/query";
import type { SortingView } from "@/api/schemas/signals";
import { Markdown } from "@/components/markdown";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import { SieveFace } from "./sieve-bits";
import { resultOf } from "./result-words";
import { toolsIn, treeOf, type FileNode } from "./sieve-tree";

const filesSchema = z.object({
  files: z.array(
    z.object({ name: z.string(), text: z.string(), own: z.boolean() }),
  ),
});

function Tree({ nodes }: Readonly<{ nodes: FileNode[] }>) {
  const t = useTranslation().t;
  return (
    <ul className="m-0 list-none p-0">
      {nodes.map((node) =>
        "files" in node ? (
          <li key={node.name}>
            <span className="flex items-center gap-2 px-2 py-1 font-medium">
              <Folder aria-hidden className="size-4 text-blue" />
              {node.name}
            </span>
            <div className="ml-4 border-l border-border pl-2.5">
              <Tree nodes={node.files} />
            </div>
          </li>
        ) : (
          <li key={node.name}>
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1 font-medium hover:bg-hover">
                <FileText
                  aria-hidden
                  className="size-4 text-muted-foreground"
                />
                {node.name}
                {node.own && (
                  <span className="text-[12px] font-normal text-muted-foreground">
                    {t("signals.sieve.panel.own")}
                  </span>
                )}
              </summary>
              <div className="my-1.5 rounded-[11px] border border-border bg-surface px-4 py-3 break-words">
                <Markdown text={node.text} />
              </div>
            </details>
          </li>
        ),
      )}
    </ul>
  );
}

function Body({ sorting }: Readonly<{ sorting: SortingView }>) {
  const t = useTranslation().t;
  const { data } = useRead("/api/kobble/signals/sieve", filesSchema);
  const files = data?.files ?? [];
  const toolsFile = files.find((one) => one.name === "tools.md");
  return (
    <div className="grid gap-4 text-[14px]">
      <section>
        <h3 className="m-0 mb-1.5 text-[14px] font-semibold">
          {t("signals.sieve.panel.files")}
        </h3>
        <Tree nodes={treeOf(files)} />
      </section>
      <section>
        <h3 className="m-0 mb-1.5 text-[14px] font-semibold">
          {t("signals.sieve.panel.tools")}
        </h3>
        <ul className="m-0 grid list-none gap-2.5 p-0">
          {toolsIn(toolsFile?.text ?? "").map((tool) => (
            <li key={tool.name} className="flex items-center gap-3">
              <Wrench aria-hidden className="size-4 flex-none text-blue" />
              <span className="min-w-0">
                <b className="block font-semibold">{tool.name}</b>
                <span className="block text-[13.5px] text-muted-foreground">
                  {tool.what}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      {sorting.last.length > 0 && (
        <section>
          <h3 className="m-0 mb-1.5 text-[14px] font-semibold">
            {t("signals.sieve.panel.last")}
          </h3>
          <p className="m-0">{resultOf(sorting.last, t)}</p>
        </section>
      )}
    </div>
  );
}

export function SievePanel({
  sorting,
  open,
  onOpenChange,
}: Readonly<{
  sorting: SortingView;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>) {
  const t = useTranslation().t;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-[560px]">
        <div className="flex items-center gap-3 pr-6">
          <SieveFace />
          <div className="min-w-0">
            <DialogTitle>{t("signals.sieve.name")}</DialogTitle>
            <DialogDescription>
              {t("signals.sieve.panel.about")}
            </DialogDescription>
          </div>
        </div>
        {open && <Body sorting={sorting} />}
      </DialogContent>
    </Dialog>
  );
}
