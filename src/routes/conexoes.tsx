import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Users, Bookmark, Heart, ArrowRight, UserRound, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { supabase } from "@/integrations/supabase/client";
import { publicOptions } from "@/lib/conecta/data.functions";
import { pageHead } from "@/lib/conecta/meta";
import { toast } from "sonner";
export const Route = createFileRoute("/conexoes")({
  head: () =>
    pageHead(
      "Minhas conexões",
      "Acompanhe seus interesses e profissionais salvos, sem confundir conexões com contratações.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicOptions),
  component: Connections,
});
function Connections() {
  const { user, signIn } = useSession();
  const { data: market } = useSuspenseQuery(publicOptions);
  const qc = useQueryClient();
  const [tab, setTab] = useState("interest");
  const {
    data: rows = [],
    error,
    isLoading,
  } = useQuery({
    queryKey: ["interests", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("professional_interests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const shown = rows.filter((r) =>
    tab === "incoming" ? r.target_id === user?.id : r.user_id === user?.id && r.action === tab,
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Users size={15} /> SUA REDE, MAIS PERTO
          </div>
          <h1>Minhas conexões</h1>
          <p>Cada encontro pode ser o começo de algo maior.</p>
        </div>
        <Button asChild>
          <Link to="/match">
            Explorar profissionais <ArrowRight />
          </Link>
        </Button>
      </div>
      {!user ? (
        <div className="auth-empty">
          <span className="tool-icon pink">
            <Users />
          </span>
          <h2>Boas conexões começam com você.</h2>
          <p>Entre para acompanhar seus interesses e perfis salvos.</p>
          <Button onClick={signIn}>Entrar na minha conta</Button>
        </div>
      ) : (
        <>
          <div className="segmented connections-tabs">
            {[
              { key: "interest", label: "Meus interesses" },
              { key: "saved", label: "Perfis salvos" },
              { key: "incoming", label: "Interesse em mim" },
              { key: "pass", label: "Histórico" },
            ].map((t) => (
              <Button
                variant="ghost"
                key={t.key}
                className={tab === t.key ? "selected" : ""}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </Button>
            ))}
          </div>
          {error ? (
            <p className="text-destructive">Não foi possível carregar suas conexões.</p>
          ) : isLoading ? (
            <p>Carregando conexões…</p>
          ) : !shown.length ? (
            <div className="market-empty">
              <span className="empty-symbol">
                {tab === "saved" ? <Bookmark size={32} /> : <Heart size={32} />}
              </span>
              <h2>Sua rede está só começando.</h2>
              <p>
                {tab === "incoming"
                  ? "Quando alguém demonstrar interesse, você verá por aqui."
                  : "Conheça profissionais e guarde as conexões que fazem sentido para você."}
              </p>
              <Button asChild variant="outline">
                <Link to="/match">
                  Conhecer profissionais <ArrowRight />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="history-table">
              {shown.map((r) => {
                const p = market.profiles.find(
                  (p) => p.id === (tab === "incoming" ? r.user_id : r.target_id),
                );
                return (
                  <div key={r.id} className="history-row">
                    <span className="avatar">
                      <UserRound size={19} />
                    </span>
                    <div>
                      <strong>{p?.name ?? "Perfil não público ou indisponível"}</strong>
                      <p>
                        {p?.title ?? "Informações protegidas"} ·{" "}
                        {r.mode === "networking" ? "Networking" : "Freelancer"}
                      </p>
                    </div>
                    {tab !== "incoming" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remover conexão"
                        onClick={async () => {
                          const { error } = await supabase
                            .from("professional_interests")
                            .delete()
                            .eq("id", r.id);
                          if (error) toast.error("Não foi possível remover.");
                          else qc.invalidateQueries({ queryKey: ["interests"] });
                        }}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}
