import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ScrollText, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/conecta/session";
import { TermsBody, audienceLabel, dateTime } from "@/components/conecta/terms-body";
import { pageHead } from "@/lib/conecta/meta";
import { serviceIntent } from "@/lib/conecta/service-intent";

export const Route = createFileRoute("/termos")({
  head: () =>
    pageHead("Termos de uso", "Termos de uso da CONECTA IA para prestadores, contratantes e quem busca emprego."),
  component: TermsPage,
});

const audiences = ["provide", "hire", "job"] as const;

function TermsPage() {
  const { user } = useSession();
  const own = user ? serviceIntent(user.user_metadata["service_intent"]) : null;
  const [audience, setAudience] = useState<(typeof audiences)[number]>(own ?? "hire");
  const [versionId, setVersionId] = useState<string | null>(null);
  const docs = useQuery({
    queryKey: ["terms-documents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("terms_documents")
        .select("id,audience,version,title,summary,body,status,published_at,requires_reacceptance")
        .order("version", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const accepted = useQuery({
    queryKey: ["terms-acceptances", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("terms_acceptances")
        .select("id,audience,version,accepted_at")
        .order("accepted_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const list = (docs.data ?? []).filter((d) => d.audience === audience);
  const current = list.find((d) => d.id === versionId) ?? list.find((d) => d.status === "published") ?? list[0];
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <ScrollText size={14} /> TRANSPARÊNCIA
          </div>
          <h1>Termos de uso</h1>
          <p>Regras claras para cada perfil. Consulte a versão vigente e as anteriores.</p>
        </div>
      </div>
      <div className="segmented mb-5">
        {audiences.map((a) => (
          <Button
            key={a}
            variant="ghost"
            className={audience === a ? "selected" : ""}
            onClick={() => {
              setAudience(a);
              setVersionId(null);
            }}
          >
            {audienceLabel[a]}
          </Button>
        ))}
      </div>
      {docs.isLoading ? (
        <LoaderCircle className="animate-spin" />
      ) : !current ? (
        <p className="text-muted-foreground">Nenhum termo publicado para este perfil.</p>
      ) : (
        <div className="terms-layout">
          <article className="wizard-card">
            <span className="muted-chip">
              Versão {current.version} · {current.status === "published" ? "vigente" : "anterior"} · publicada em{" "}
              {dateTime(current.published_at)}
            </span>
            <h2 className="mt-3">{current.title}</h2>
            {current.summary && <p className="terms-summary">{current.summary}</p>}
            <TermsBody body={current.body} />
          </article>
          <aside className="flex flex-col gap-4">
            <div className="wizard-card">
              <h3 className="font-semibold">Histórico de versões</h3>
              <ul className="terms-versions">
                {list.map((d) => (
                  <li key={d.id}>
                    <button type="button" className={d.id === current.id ? "active" : ""} onClick={() => setVersionId(d.id)}>
                      Versão {d.version} · {dateTime(d.published_at)}
                      {d.status === "published" && <b> · vigente</b>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {user && (
              <div className="wizard-card">
                <h3 className="font-semibold">Seus aceites</h3>
                {!accepted.data?.length ? (
                  <p className="text-sm text-muted-foreground">Nenhum aceite registrado ainda.</p>
                ) : (
                  <ul className="terms-versions">
                    {accepted.data.map((a) => (
                      <li key={a.id}>
                        {audienceLabel[a.audience] ?? a.audience} · versão {a.version}
                        <br />
                        <small>{dateTime(a.accepted_at)}</small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
