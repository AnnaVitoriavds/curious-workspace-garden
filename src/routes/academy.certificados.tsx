import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/conecta/session";
import { pageHead } from "@/lib/conecta/meta";
import { Award, Download, ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/academy/certificados")({
  head: () => pageHead("Meus Certificados", "Visualize e baixe seus certificados oficiais Conecta Academy."),
  component: CertificatesPage,
});

function CertificatesPage() {
  const { user } = useSession();

  const { data: certs = [], isLoading } = useQuery({
    queryKey: ["academy-certificates", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("academy_certificates")
        .select("*, academy_courses(title, duration_hours)")
        .eq("user_id", user!.id);
      if (error) throw error;
      return data;
    },
  });

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("name").eq("id", user!.id).single();
      return data;
    },
  });

  return (
    <div className="cx-dash space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/academy" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft size={15} /> Voltar para o Academy
        </Link>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Meus Certificados</h1>
          <p className="text-sm text-muted-foreground">Baixe e compartilhe suas conquistas profissionais emitidas pelo Conecta Academy.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="p-8 text-center">Carregando certificados…</div>
      ) : certs.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-3xl border border-border p-8">
          <Award size={48} className="mx-auto text-muted-foreground mb-3 opacity-50" />
          <h3 className="font-bold text-lg">Você ainda não possui certificados</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-6">Conclua todas as aulas de um curso para emitir o seu certificado oficial.</p>
          <Button asChild>
            <Link to="/academy">Explorar Cursos</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certs.map((cert: any) => (
            <div
              key={cert.id}
              className="rounded-3xl border border-border bg-card p-6 space-y-4 relative overflow-hidden shadow-lg"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold">
                  <ShieldCheck size={14} /> Certificado Oficial
                </span>
                <span className="text-xs text-muted-foreground">
                  Emitido em {new Date(cert.issued_at).toLocaleDateString("pt-BR")}
                </span>
              </div>

              <div>
                <h3 className="text-xl font-extrabold text-foreground mt-2">{cert.academy_courses?.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Aluno(a): <strong className="text-foreground">{profile?.name || user?.user_metadata["full_name"] || "Estudante Conecta"}</strong>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Carga horária: <strong className="text-foreground">{cert.academy_courses?.duration_hours || 10} horas</strong>
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-muted/40 border border-border flex items-center justify-between text-xs">
                <div>
                  <span className="text-muted-foreground block">Código de Validação</span>
                  <code className="font-mono font-bold text-emerald-400">{cert.code}</code>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const w = window.open("", "_blank");
                    if (w) {
                      w.document.write(`
                        <html>
                          <head>
                            <title>Certificado - ${cert.academy_courses?.title}</title>
                            <style>
                              body { font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #0f172a; color: #f8fafc; }
                              .cert { border: 8px double #10b981; padding: 60px; text-align: center; border-radius: 24px; max-width: 800px; background: #1e293b; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
                              h1 { color: #34d399; font-size: 32px; margin-bottom: 8px; }
                              h2 { font-size: 24px; margin: 20px 0; font-weight: normal; }
                              .name { font-size: 36px; font-weight: bold; color: #facc15; border-bottom: 2px solid #334155; padding-bottom: 12px; display: inline-block; }
                              .meta { margin-top: 30px; display: flex; justify-content: space-between; font-size: 14px; color: #94a3b8; }
                            </style>
                          </head>
                          <body>
                            <div class="cert">
                              <div style="font-size: 14px; text-transform: uppercase; letter-spacing: 3px; color: #34d399; margin-bottom: 10px;">CONECTA ACADEMY • CERTIFICADO DE CONCLUSÃO</div>
                              <h1>Certificamos que</h1>
                              <div class="name">${profile?.name || "Estudante Conecta"}</div>
                              <h2>concluiu com êxito o curso profissionalizante <br/><strong>${cert.academy_courses?.title}</strong></h2>
                              <p>Carga horária total de ${cert.academy_courses?.duration_hours || 10} horas com aproveitamento integral.</p>
                              <div class="meta">
                                <span>Data: ${new Date(cert.issued_at).toLocaleDateString("pt-BR")}</span>
                                <span>Código de Validação: <strong>${cert.code}</strong></span>
                              </div>
                            </div>
                          </body>
                        </html>
                      `);
                      w.document.close();
                      w.print();
                    }
                  }}
                  className="gap-2"
                >
                  <Download size={15} /> Baixar PDF
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
