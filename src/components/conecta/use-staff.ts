import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { staffRole } from "@/lib/conecta/admin";
import { useSession } from "./session";

/** The signed-in person's own staff role (null for everyone else). Display only: the database checks permissions. */
export function useStaff() {
  const { user } = useSession();
  return useQuery({
    queryKey: ["staff", user?.id],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("admin_staff")
        .select("staff_role,job_title")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      const role = staffRole(data?.staff_role);
      return role ? { role, title: data?.job_title ?? "" } : null;
    },
  });
}
