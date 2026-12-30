import { useQuery } from "@tanstack/react-query";

import { projectService } from "@/services/project.service";

export const projectsKey = ["projects"] as const;

export function useProjects() {
  return useQuery({ queryKey: projectsKey, queryFn: projectService.list });
}