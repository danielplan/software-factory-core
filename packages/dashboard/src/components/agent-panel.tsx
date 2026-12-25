// An agent's panel, only to read: its face and a line, its files as a tree
// (tap one to read it in place; an example card is shown as it looks), its
// tools and what Kobble itself makes sure of. It shows the real files the
// agent works from, never a copy of their words here. Sieve, Doodle and the
// Expert open the same one.

import {
  ArrowRightLeft,
  Bookmark,
  Eye,
  FileText,
  Folder,
  Inbox,
  ListTodo,
  type LucideIcon,
  MessageCircleQuestion,
  MousePointerClick,
  PenLine,
  Play,
  Quote,
  Search,
  Send,
  ShieldQuestion,
  SquareParking,
  StickyNote,
  Wand,
  BookOpen,
  Pointer,
  Wrench,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { Markdown } from "@/components/markdown";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  type FileNode,
  promisesIn,
  toolKind,
  toolsIn,
  treeOf,
} from "@/lib/agent-files";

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

const TOOL_ICONS: Record<string, LucideIcon> = {
  card: StickyNote,
  arrange: ArrowRightLeft,
  look: Eye,
  ask: MessageCircleQuestion,
  write: PenLine,
  run: Play,
  use: MousePointerClick,
  search: Search,
  call: ShieldQuestion,
  park: SquareParking,
  send: Send,
  point: Pointer,
  change: Wand,
  signals: Inbox,
  tickets: ListTodo,
  read: BookOpen,
  extract: Quote,
  remember: Bookmark,
};

function ToolIcon({ name }: Readonly<{ name: string }>) {
  const Icon = TOOL_ICONS[toolKind(name)] ?? Wrench;
  return <Icon aria-hidden className="size-4 flex-none text-blue" />;
}

// The frame takes the height the card says it needs, so none of it is cut.
function useCardHeight() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(300);
  useEffect(() => {
    const hear = (event: MessageEvent) => {
      // A sandboxed frame has no origin of its own.
      if (event.origin !== "null") return;
      const said = event.data as { type?: unknown; height?: unknown } | null;
      const own: unknown = frame.current?.contentWindow;
      if (event.source !== own) return;
      if (said?.type === "size" && typeof said.height === "number")
        setHeight(said.height);
    };
    window.addEventListener("message", hear);
    return () => {
      window.removeEventListener("message", hear);
    };
  }, []);
  return { frame, height };
}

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
  const { frame, height } = useCardHeight();
  return (
    <iframe
      ref={frame}
      style={{ height }}
      title={name}
      sandbox={SKETCH_SANDBOX}
      srcDoc={document}
      className="block w-full border-0"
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
              <ToolIcon name={tool.name} />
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
  // Closed, the focus goes back to what opened it.
  const opener = useRef<Element | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[88dvh] overflow-y-auto sm:max-w-[560px]"
        onOpenAutoFocus={() => {
          opener.current = document.activeElement;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          (opener.current as HTMLElement | null)?.focus();
        }}
      >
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
