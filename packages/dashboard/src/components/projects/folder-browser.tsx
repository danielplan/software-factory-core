// Picks a folder on this computer: the folder looked into, with a way up and
// the folders in it (a repository or one that already has a factory says
// so). The page cannot see the disk; Kobble's server lists it
// (/api/projects/folders), for this computer only.

import { ArrowUp, Folder, GitBranch } from "lucide-react";
import { useTranslation } from "react-i18next";

import { messageOf } from "@/api/client";
import { getChecked } from "@/api/query";
import { type FoldersView, foldersSchema } from "@/api/schemas/projects";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// The folder to look into now (null: the home folder) and what it holds.
export function useFolders(
  path: string | null,
  enabled: boolean,
): {
  view: FoldersView | null;
  problem: string | null;
} {
  const [view, setView] = useState<FoldersView | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    const asked = path === null ? "" : `?path=${encodeURIComponent(path)}`;
    const address = `/api/projects/folders${asked}`;
    getChecked(address, foldersSchema).then(
      (read) => {
        if (!current) return;
        setView(read);
        setProblem(null);
      },
      (error: unknown) => {
        if (current) setProblem(messageOf(error));
      },
    );
    return () => {
      current = false;
    };
  }, [path, enabled]);
  return { view, problem };
}

export function FolderBrowser({
  view,
  problem,
  onGo,
}: Readonly<{
  view: FoldersView | null;
  problem: string | null;
  onGo: (path: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!view?.parent}
          onClick={() => {
            if (view?.parent) onGo(view.parent);
          }}
          aria-label={t("projects.up")}
          className="grid size-8 flex-none place-items-center rounded-lg border border-border bg-card outline-none hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-[#e8e9ee] disabled:opacity-40"
        >
          <ArrowUp aria-hidden className="size-4" />
        </button>
        <PathField path={view?.path ?? ""} onGo={onGo} />
      </div>
      {problem && (
        <p role="alert" className="text-[12.5px] text-destructive">
          {problem}
        </p>
      )}
      <ul
        aria-label={t("projects.folders")}
        className="grid max-h-56 gap-0.5 overflow-y-auto rounded-lg border border-border p-1"
      >
        {view?.folders.length === 0 && (
          <li className="px-2 py-1.5 text-[12.5px] text-muted-foreground">
            {t("projects.noFolders")}
          </li>
        )}
        {view?.folders.map((folder) => (
          <li key={folder.path}>
            <button
              type="button"
              onClick={() => {
                onGo(folder.path);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] outline-none hover:bg-accent focus-visible:bg-accent"
            >
              {folder.repository ? (
                <GitBranch aria-hidden className="size-4 flex-none" />
              ) : (
                <Folder
                  aria-hidden
                  className={cn("size-4 flex-none text-muted-foreground")}
                />
              )}
              <span className="min-w-0 flex-1 truncate">{folder.name}</span>
              {folder.factory && (
                <span className="flex-none text-[11.5px] text-muted-foreground">
                  {t("projects.hasFactory")}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The folder's path, which can be written or pasted: Enter goes there.
function PathField({
  path,
  onGo,
}: Readonly<{ path: string; onGo: (path: string) => void }>) {
  const t = useTranslation().t;
  const [written, setWritten] = useState<string | null>(null);
  return (
    <Input
      aria-label={t("projects.path")}
      value={written ?? path}
      className="min-w-0 flex-1 font-mono text-[12px]"
      onChange={(event) => {
        setWritten(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || !written?.trim()) return;
        onGo(written.trim());
        setWritten(null);
      }}
      onBlur={() => {
        setWritten(null);
      }}
    />
  );
}
