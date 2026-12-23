// Add project: a folder already on this computer, or a GitHub link whose
// repository Kobble fetches into its own projects folder. A repository
// without a factory starts setting one up once it is open.

import { Check, Download } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { openProject } from "@/api/project";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { FolderBrowser, useFolders } from "./folder-browser";
import { readProjectsAgain } from "./use-projects";

type Way = "folder" | "link";

export function AddProject({
  open,
  onOpenChange,
}: Readonly<{ open: boolean; onOpenChange: (open: boolean) => void }>) {
  const t = useTranslation().t;
  const [way, setWay] = useState<Way>("folder");
  const [path, setPath] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const { view, problem: unreadable } = useFolders(path, open);
  const add = async () => {
    setProblem(null);
    try {
      const body = way === "folder" ? { folder: view?.path } : { link };
      const added = await post<{ id: string }>("/api/projects/add", body);
      await readProjectsAgain();
      onOpenChange(false);
      openProject(added.id);
    } catch (error) {
      setProblem(messageOf(error));
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setProblem(null);
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("projects.addTitle")}</DialogTitle>
          <DialogDescription>{t("projects.addAbout")}</DialogDescription>
        </DialogHeader>
        <WayChoice
          way={way}
          onChange={(next) => {
            setWay(next);
            setProblem(null);
          }}
        />
        {way === "folder" ? (
          <FolderBrowser view={view} problem={unreadable} onGo={setPath} />
        ) : (
          <LinkField link={link} onChange={setLink} />
        )}
        {problem && (
          <p role="alert" className="text-[12.5px] text-destructive">
            {problem}
          </p>
        )}
        <DialogFooter>
          <Button
            onClick={add}
            disabled={way === "folder" ? !view : link.trim() === ""}
          >
            {way === "folder" ? (
              <Check aria-hidden />
            ) : (
              <Download aria-hidden />
            )}
            {way === "folder" ? t("projects.useFolder") : t("projects.fetch")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WayChoice({
  way,
  onChange,
}: Readonly<{ way: Way; onChange: (way: Way) => void }>) {
  const t = useTranslation().t;
  const ways: { id: Way; label: string }[] = [
    { id: "folder", label: t("projects.fromFolder") },
    { id: "link", label: t("projects.fromLink") },
  ];
  return (
    <div
      role="radiogroup"
      aria-label={t("projects.addTitle")}
      className="grid grid-cols-2 gap-1 rounded-lg bg-surface p-1"
    >
      {ways.map((one) => (
        <button
          key={one.id}
          type="button"
          role="radio"
          aria-checked={way === one.id}
          onClick={() => {
            onChange(one.id);
          }}
          className={cn(
            "rounded-md px-2 py-1.5 text-[13px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-[#e8e9ee]",
            way === one.id
              ? "bg-card shadow-[0_1px_1px_rgb(20_24_36/0.06)]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {one.label}
        </button>
      ))}
    </div>
  );
}

function LinkField({
  link,
  onChange,
}: Readonly<{ link: string; onChange: (link: string) => void }>) {
  const t = useTranslation().t;
  return (
    <div className="grid gap-1.5">
      <label htmlFor="project-link" className="text-[13px] font-medium">
        {t("projects.linkLabel")}
      </label>
      <Input
        id="project-link"
        value={link}
        placeholder="https://github.com/owner/repository"
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      <p className="text-[12.5px] text-muted-foreground">
        {t("projects.linkHelp")}
      </p>
    </div>
  );
}
