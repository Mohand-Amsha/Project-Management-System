import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api";
import { organizationService } from "@/services/organization.service";

export const organizationKey = ["organization"] as const;

export function useOrganization() {
  return useQuery({
    queryKey: organizationKey,
    queryFn: organizationService.get,
  });
}

export function useUpdateOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: organizationService.update,
    onSuccess: (org) => {
      queryClient.setQueryData(organizationKey, org);
      toast.success("Organization updated");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}