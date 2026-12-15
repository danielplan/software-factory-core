// The projects on this computer's list, read from the hub and kept fresh:
// their small numbers (cards building, new signals) change as work goes on.
// A server without a hub (one project, answering alone) has no list.

import { useQuery } from "@tanstack/react-query";

import { getChecked, queryClient } from "@/api/query";
import { type ProjectsView, projectsSchema } from "@/api/schemas/projects";

export const PROJECTS_KEY = ["/api/projects"] as const;
const EVERY = 5000;

export function useProjects(): {
  data: ProjectsView | null;
  loading: boolean;
} {
  const query = useQuery({
    queryKey: PROJECTS_KEY,
    queryFn: () => getChecked("/api/projects", projectsSchema),
    refetchInterval: EVERY,
    retry: false,
  });
  return { data: query.data ?? null, loading: query.isPending };
}

// After a button changed the list.
export function readProjectsAgain(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
}
