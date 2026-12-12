import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { queryOptions } from "@tanstack/react-query";
import type { Database } from "@/integrations/supabase/types";
export const publicData = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_ANON_KEY"];
  if (!url || !key) {
    return { opportunities: [], profiles: [] };
  }
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const [opportunities, profiles] = await Promise.all([
    client
      .from("opportunities")
      .select("id,title,description,category,service_category,skills,location,budget,budget_mode,budget_min,budget_max,details,created_at,owner_id,job_salary,job_contract_type,job_hours,job_benefits,job_requirements")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(100),
    client
      .from("profiles")
      .select("id,name,title,bio,location,skills,hourly_rate,available,avatar_path,service_intent")
      .eq("is_public", true)
      .limit(100),
  ]);
  if (opportunities.error || profiles.error)
    throw new Error("Não foi possível carregar as oportunidades.");
  return { opportunities: opportunities.data ?? [], profiles: profiles.data ?? [] };
});
export const publicOptions = queryOptions({
  queryKey: ["public-marketplace"],
  queryFn: () => publicData(),
  staleTime: 30000,
});
