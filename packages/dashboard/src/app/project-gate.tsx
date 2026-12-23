// Which project the page is open on. Kobble serves several from one
// address: the page opens the one it was on in this tab, else the one the
// command started in, else the first. Before there is a list, or when the
// server answers alone (one project, no list), the page is as it always was.
// A project that is stopped, or could not start, says so with a Start
// instead of a factory that does not answer.

import { Loader2, Play, Plus } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { chooseProject, useCurrentProject } from "@/api/project";
import type { ProjectView } from "@/api/schemas/projects";
import { messageOf, post } from "@/api/client";
import { AddProject } from "@/components/projects/add-project";
import { ProjectPicker } from "@/components/projects/project-picker";
import { ProjectTile } from "@/components/projects/project-tile";
import {
  readProjectsAgain,
  useProjects,
} from "@/components/projects/use-projects";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function ProjectGate({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { data, loading } = useProjects();
  const current = useCurrentProject();
  const known = data?.projects.some((one) => one.id === current) ?? false;
  useEffect(() => {
    if (data === null || known || data.projects.length === 0) return;
    const first = data.projects.find((one) => one.running) ?? data.projects[0];
    chooseProject(data.opening ?? first?.id ?? null);
  }, [data, known]);
  if (loading) return <Opening />;
  if (data === null) return <>{children}</>;
  if (data.projects.length === 0) return <NoProjects />;
  const project = data.projects.find((one) => one.id === current);
  if (!project) return <Opening />;
  if (!project.running) return <NotRunning project={project} />;
  return <div key={project.id}>{children}</div>;
}

function Opening() {
  const t = useTranslation().t;
  return (
    <p className="pt-[30vh] text-center text-muted-foreground">
      <Loader2 className="mr-2 inline size-4 animate-spin" aria-hidden />
      {t("shell.opening")}
    </p>
  );
}

// A screen of its own in the middle, with the picker above it.
function Centered({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-sm content-center justify-items-center gap-5 px-6 py-10 text-center">
      {children}
    </main>
  );
}

function NoProjects() {
  const t = useTranslation().t;
  const [adding, setAdding] = useState(true);
  return (
    <Centered>
      <h1 className="text-[20px] font-semibold">{t("projects.noneTitle")}</h1>
      <p className="text-muted-foreground">{t("projects.noneAbout")}</p>
      <Button
        onClick={() => {
          setAdding(true);
        }}
      >
        <Plus aria-hidden />
        {t("projects.add")}
      </Button>
      <AddProject open={adding} onOpenChange={setAdding} />
    </Centered>
  );
}

function NotRunning({ project }: Readonly<{ project: ProjectView }>) {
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
  const why = problem ?? project.problem;
  return (
    <Centered>
      <div className="flex w-56 flex-col text-left">
        <ProjectPicker />
      </div>
      <ProjectTile name={project.name} color={project.color} size={48} />
      <h1 className="text-[20px] font-semibold">
        {t(why ? "projects.couldNotStart" : "projects.notRunning", {
          name: project.name,
        })}
      </h1>
      <p className="text-muted-foreground">
        {why ?? t("projects.notRunningAbout")}
      </p>
      <Button busy={project.starting} onClick={start}>
        <Play aria-hidden />
        {t("projects.start")}
      </Button>
    </Centered>
  );
}
