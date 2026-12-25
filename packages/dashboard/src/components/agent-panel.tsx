// An agent's panel, only to read: its face and a line, its files as a tree
// (tap one to read it in place; an example card is shown as it looks), its
// tools and what Kobble itself makes sure of. It shows the real files the
// agent works from, never a copy of their words here. Sieve, Doodle and the
// Expert open the same one.

import { FileText, Folder, Wrench } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { Markdown } from "@/components/markdown";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { type FileNode, promisesIn, toolsIn, treeOf } from "@/lib/agent-files";

import { CARD_STYLES } from "../../../core/src/kobble/card-styles.ts";
import {
  interactiveDocument,
  SKETCH_SANDBOX,
} from "../../../core/src/kobble/interactive-sketch.ts";

export const agentFileSchema = z.object({
  name: z.string(),
  text: z.string(),
  own: z.boolean(),
});

export type AgentFileView = z.infer<typeof agentFileSchema>;

function Example({ name, html }: Readonly<{ name: string; html: string }>) {
  const document = interactiveDocument(
    html,
    {},
    {
      styles: CARD_STYLES,
      state: null,
      says: false,
      width: 480,
      notes: { new: "", open: "", hidden: true },
    },
  );
  return (
    <iframe
      title={name}
      sandbox={SKETCH_SANDBOX}
      srcDoc={document}
      className="block h-[300px] w-full border-0"
    />
  );
}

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
                    {t("shell.agentPanel.own")}
                  </span>
                )}
              </summary>
              <div className="my-1.5 rounded-[11px] border border-border bg-surface px-4 py-3 break-words">
                {node.name.endsWith(".html") ? (
                  <Example name={node.name} html={node.text} />
                ) : (
                  <Markdown text={node.text} />
                )}
              </div>
            </details>
          </li>
        ),
      )}
    </ul>
  );
}

const Part = ({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) => (
  <section>
    <h3 className="m-0 mb-1.5 text-[14px] font-semibold">{title}</h3>
    {children}
  </section>
);

function Files({ files }: Readonly<{ files: readonly AgentFileView[] }>) {
  const t = useTranslation().t;
  const toolsFile = files.find((one) => one.name === "tools.md")?.text ?? "";
  const promises = promisesIn(toolsFile);
  return (
    <>
      <Part title={t("shell.agentPanel.files")}>
        <Tree nodes={treeOf(files)} />
      </Part>
      <Part title={t("shell.agentPanel.tools")}>
        <ul className="m-0 grid list-none gap-2.5 p-0">
          {toolsIn(toolsFile).map((tool) => (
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
        {promises && (
          <div className="mt-3 text-[13.5px] text-muted-foreground">
            <Markdown text={promises} />
          </div>
        )}
      </Part>
    </>
  );
}

export function AgentPanel({
  face,
  name,
  about,
  files,
  open,
  onOpenChange,
  children,
}: Readonly<{
  face: ReactNode;
  name: string;
  about: string;
  files: readonly AgentFileView[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // What only this agent says, under its tools.
  children?: ReactNode;
}>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-[560px]">
        <div className="flex items-center gap-3 pr-6">
          {face}
          <div className="min-w-0">
            <DialogTitle>{name}</DialogTitle>
            <DialogDescription>{about}</DialogDescription>
          </div>
        </div>
        <div className="grid min-w-0 gap-4 text-[14px]">
          {open && <Files files={files} />}
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
