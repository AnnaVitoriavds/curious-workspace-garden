import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  CheckCheck,
  Star,
  HeartHandshake,
  MessageCircle,
  Heart,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSession } from "./session";
import { useConnections, connectionKey } from "./use-connections";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
const kinds = {
  interest: { icon: Heart, label: "demonstrou interesse em você" },
  super: { icon: Star, label: "enviou um Super Match para você" },
  match: { icon: HeartHandshake, label: "deu match com você" },
  message: { icon: MessageCircle, label: "enviou uma mensagem" },
  closed: { icon: XCircle, label: "encerrou uma conexão" },
};
export function Notifications() {
  const { user, signIn } = useSession();
  const { data } = useConnections();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  async function mark() {
    if (!user) return;
    const { error } = await supabase
      .from("connection_notifications")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null);
    if (error) toast.error("Não foi possível marcar as notificações.");
    else qc.invalidateQueries({ queryKey: connectionKey(user.id) });
  }
  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        if (!user) {
          signIn();
          return;
        }
        setOpen(v);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="notification-trigger"
          aria-label={`Notificações${data?.unread ? `, ${data.unread} não lidas` : ""}`}
          title="Notificações"
        >
          <Bell />
          {!!data?.unread && <span className="notification-dot" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="notification-popover">
        <div className="notification-heading">
          <h3>Suas novidades</h3>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Marcar todas como lidas"
            title="Marcar todas como lidas"
            onClick={mark}
          >
            <CheckCheck />
          </Button>
        </div>
        {data?.notifications.length ? (
          <div className="notification-list">
            {data.notifications.map((n) => {
              const kind = kinds[n.kind as keyof typeof kinds] ?? kinds.interest;
              const name =
                data.people.find((p) => p.id === n.actor_id)?.name ?? "Uma pessoa da comunidade";
              return (
                <Button
                  asChild
                  variant="ghost"
                  key={n.id}
                  className={`notification-row ${n.read_at ? "" : "unread"}`}
                >
                  {n.match_id ? (
                    <Link
                      to="/conversas"
                      search={{ match: n.match_id }}
                      onClick={() => setOpen(false)}
                    >
                      <kind.icon />
                      <div>
                        <p>
                          <strong>{name}</strong> {kind.label}.
                        </p>
                        <span>{new Date(n.created_at).toLocaleString("pt-BR")}</span>
                      </div>
                    </Link>
                  ) : (
                    <Link
                      to="/conexoes"
                      search={{ tab: "incoming" }}
                      onClick={() => setOpen(false)}
                    >
                      <kind.icon />
                      <div>
                        <p>
                          <strong>{name}</strong> {kind.label}.
                        </p>
                        <span>{new Date(n.created_at).toLocaleString("pt-BR")}</span>
                      </div>
                    </Link>
                  )}
                </Button>
              );
            })}
          </div>
        ) : (
          <div className="notification-empty">
            <Bell />
            <p>Nenhuma novidade por enquanto.</p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
