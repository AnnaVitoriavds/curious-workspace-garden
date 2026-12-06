import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { loadConnections } from "@/lib/conecta/connections.functions";
import { useSession } from "./session";
import { supabase } from "@/integrations/supabase/client";
export const connectionKey = (id: string | undefined) => ["connections", id] as const;
export function useConnections() {
  const { user } = useSession();
  const load = useServerFn(loadConnections);
  return useQuery({
    queryKey: connectionKey(user?.id),
    enabled: !!user,
    queryFn: () => load(),
    staleTime: 10000,
  });
}
export function useConnectionUpdates() {
  const { user } = useSession();
  const qc = useQueryClient();
  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let subscribed = false;
    const invalidate = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        qc.invalidateQueries({ queryKey: connectionKey(user.id) });
        qc.invalidateQueries({ queryKey: ["dashboard"] });
        qc.invalidateQueries({ queryKey: ["chat"] });
      }, 160);
    };
    const channel = supabase
      .channel(`connection-events-${user.id}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "connection_notifications",
          filter: `user_id=eq.${user.id}`,
        },
        invalidate,
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          if (subscribed) invalidate();
          subscribed = true;
        }
      });
    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [user?.id, qc]);
}
