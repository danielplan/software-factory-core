// The project picker, under the project's name in the sidebar: the project
// open now (its colour tile and name) opens a list of every project on this
// computer, each with its small numbers (cards the builder is working on,
// new signals), a Start for one that is stopped, and Add project at the
// end. Choosing a project opens its own signals, board and kobolds; a
// project's records never mix with another's.

import {
  Check,
  ChevronsUpDown,
  Hammer,
  Play,
  Plus,
  Radio,
} from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { openProject, useCurrentProject } from "@/api/project";
import type { ProjectView } from "@/api/schemas/projects";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { AddProject } from "./add-project";
import { ProjectTile } from "./project-tile";
import { readProjectsAgain, useProjects } from "./use-projects";

// The list: soft in when it opens, soft out when it closes.
const LIST = [
  "z-50 grid w-[min(20rem,calc(100vw-1.5rem))] gap-0.5 rounded-xl border border-border bg-card p-1.5 text-[13px]",
  "shadow-[0_12px_32px_-12px_rgb(20_24_36/0.25)]",
  "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
  "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1 data-[state=open]:zoom-in-95 data-[state=open]:duration-200",
].join(" ");

export function ProjectPicker({ onGo }: Readonly<{ onGo?: () => void }>) {
  const t = useTranslation().t;
  const { data } = useProjects();
  const current = useCurrentProject();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  if (data === null) return null;
  const shown = data.projects.find((one) => one.id === current);
  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label={t("projects.switch")}
            className="mx-2 mb-3 flex min-w-0 items-center gap-2 rounded-lg border border-sidebar-border px-2 py-1.5 text-left text-[13px] outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-[#e8e9ee] data-[state=open]:bg-accent"
          >
            {shown ? (
              <ProjectTile name={shown.name} color={shown.color} size={22} />
            ) : null}
            <span className="min-w-0 flex-1 truncate font-medium">
              {shown?.name ?? t("projects.none")}
            </span>
            <ChevronsUpDown
              aria-hidden
              className="size-3.5 flex-none text-muted-foreground"
            />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={4} className={LIST}>
            <ul className="grid gap-0.5" aria-label={t("projects.list")}>
              {data.projects.map((project) => (
                <Row
                  key={project.id}
                  project={project}
                  current={project.id === current}
                  onOpen={() => {
                    setOpen(false);
                    onGo?.();
                    openProject(project.id);
                  }}
                />
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setAdding(true);
              }}
              className="mt-0.5 flex items-center gap-2 rounded-lg border-t border-border px-2 py-2 text-left font-medium text-foreground-2 outline-none hover:bg-accent focus-visible:bg-accent"
            >
              <Plus aria-hidden className="size-4 flex-none" />
              {t("projects.add")}
            </button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <AddProject open={adding} onOpenChange={setAdding} />
    </>
  );
}

function Row({
  project,
  current,
  onOpen,
}: Readonly<{ project: ProjectView; current: boolean; onOpen: () => void }>) {
  const t = useTranslation().t;
  const [problem, setProblem] = useState<string | null>(null);
  const start = async () => {
    setProblem(null);
    try {
      await post("/api/projects/start", { id: project.id });
    } catch (error) {
      setProblem(messageOf(error));
    }
    await readProjectsAgain();
  };
  return (
    <li className="grid">
      <div
        className={cn(
          "flex items-center gap-1 rounded-lg",
          current && "bg-accent",
        )}
      >
        <button
          type="button"
          onClick={onOpen}
          aria-current={current ? "true" : undefined}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-2 text-left outline-none hover:bg-accent focus-visible:bg-accent"
        >
          <ProjectTile name={project.name} color={project.color} />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="truncate">{project.name}</span>
              {current && <Check aria-hidden className="size-3.5 flex-none" />}
            </span>
            <Badges project={project} />
          </span>
        </button>
        {!project.running && (
          <Button
            variant="outline"
            size="sm"
            className="mr-1"
            busy={project.starting}
            onClick={start}
          >
            <Play aria-hidden />
            {t("projects.start")}
          </Button>
        )}
      </div>
      {problem && (
        <p role="alert" className="px-2 pb-1 text-[12px] text-destructive">
          {problem}
        </p>
      )}
    </li>
  );
}

// What the project is doing, small: or why it is not running.
function Badges({ project }: Readonly<{ project: ProjectView }>) {
  const t = useTranslation().t;
  if (!project.running)
    return (
      <span className="truncate text-[12px] text-muted-foreground">
        {project.starting
          ? t("projects.starting")
          : (project.problem ?? t("projects.stopped"))}
      </span>
    );
  if (project.setup)
    return (
      <span className="truncate text-[12px] text-muted-foreground">
        {t("projects.needsSetup")}
      </span>
    );
  return (
    <span className="flex items-center gap-3 text-[12px] text-muted-foreground">
      <span
        className="flex items-center gap-1"
        title={t("projects.building", { count: project.building })}
      >
        <Hammer aria-hidden className="size-3" />
        <span aria-label={t("projects.building", { count: project.building })}>
          {project.building}
        </span>
      </span>
      <span
        className="flex items-center gap-1"
        title={t("projects.newSignals", { count: project.signals })}
      >
        <Radio aria-hidden className="size-3" />
        <span aria-label={t("projects.newSignals", { count: project.signals })}>
          {project.signals}
        </span>
      </span>
    </span>
  );
}
