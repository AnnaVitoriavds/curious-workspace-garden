import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { defaultFeeBrackets, type FeeBracket } from "@/lib/conecta/pricing";

/** Current hirer fee brackets set in the admin console; falls back to the starting brackets while loading. */
export function useFeeBrackets() {
  const q = useQuery({
    queryKey: ["fee-brackets"],
    staleTime: 60_000,
    queryFn: async (): Promise<FeeBracket[]> => {
      const { data, error } = await supabase
        .from("fee_brackets")
        .select("position,up_to,rate")
        .order("position");
      if (error) throw error;
      const rows = (data ?? []).map((r) => ({
        upTo: r.up_to === null ? null : Number(r.up_to),
        rate: Number(r.rate),
      }));
      return rows.length ? rows : defaultFeeBrackets;
    },
  });
  return { brackets: q.data ?? defaultFeeBrackets, loaded: q.isSuccess, query: q };
}
