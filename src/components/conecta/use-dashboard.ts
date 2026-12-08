import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Real counts for the signed-in person's home screen. Nothing here is estimated. */
export function useDashboard(userId: string | undefined) {
  return useQuery({
    queryKey: ["dashboard", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null;
      const [profile, portfolio, matches, proposals, contracts, mine, details] = await Promise.all([
        supabase
          .from("profiles")
          .select("name,title,bio,location,skills,avatar_path,available")
          .eq("id", userId)
          .maybeSingle(),
        supabase.from("portfolio_items").select("kind").eq("user_id", userId),
        supabase
          .from("professional_matches")
          .select("id", { count: "exact", head: true })
          .eq("status", "active"),
        supabase.from("proposals").select("status,provider_id,hirer_id").limit(500),
        supabase
          .from("contracts")
          .select("status,provider_id,hirer_id,service_amount,hirer_total")
          .limit(500),
        supabase.from("opportunities").select("category,status").eq("owner_id", userId),
        supabase.from("account_details").select("hirer_type,company_name").eq("user_id", userId).maybeSingle(),
      ]);
      const props = proposals.data ?? [];
      const cons = contracts.data ?? [];
      const items = portfolio.data ?? [];
      const ops = mine.data ?? [];
      const asProvider = cons.filter((c) => c.provider_id === userId);
      const asHirer = cons.filter((c) => c.hirer_id === userId);
      return {
        profile: profile.data,
        portfolio: items.length,
        courses: items.filter((i) => i.kind === "course").length,
        certificates: items.filter((i) => i.kind === "certificate").length,
        matches: matches.count ?? 0,
        sent: props.filter((p) => p.provider_id === userId).length,
        sentOpen: props.filter((p) => p.provider_id === userId && p.status === "sent").length,
        received: props.filter((p) => p.hirer_id === userId).length,
        receivedOpen: props.filter((p) => p.hirer_id === userId && p.status === "sent").length,
        providerActive: asProvider.filter((c) => c.status === "active").length,
        providerActiveValue: asProvider
          .filter((c) => c.status === "active")
          .reduce((s, c) => s + Number(c.service_amount), 0),
        hirerPending: asHirer.filter((c) => c.status === "pending").length,
        hirerActive: asHirer.filter((c) => c.status === "active").length,
        hirerActiveValue: asHirer
          .filter((c) => c.status === "active")
          .reduce((s, c) => s + Number(c.hirer_total), 0),
        published: ops.filter((o) => o.category !== "empregos").length,
        jobs: ops.filter((o) => o.category === "empregos").length,
        company: details.data?.hirer_type === "pj" ? details.data.company_name || "Sua empresa" : null,
      };
    },
  });
}
