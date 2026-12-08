import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FilePlus2, LoaderCircle, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { TermsBody, audienceLabel, dateTime } from "@/components/conecta/terms-body";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/termos")({ component: AdminTerms });

const audiences = ["provide", "hire", "job"] as const;
type Draft = { id: string | null; audience: string; title: string; summary: string; body: string; requires: boolean };
const statusLabel: Record<string, string> = { draft: "Rascunho", published: "Vigente", retired: "Anterior" };

function AdminTerms() {
  const qc = useQueryClient();
  const [audience, setAudience] = useState<(typeof audiences)[number]>("hire");
  const [edit, setEdit] = useState<Draft | null>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const docs = useQuery({
    queryKey: ["admin-terms"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_terms");
      if (error) throw error;
      return data;
    },
  });
  const list = (docs.data ?? []).filter((d) => d.audience === audience);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-terms"] });
    void qc.invalidateQueries({ queryKey: ["terms-documents"] });
    void qc.invalidateQueries({ queryKey: ["pending-terms"] });
  };

  async function save() {
    if (!edit) return;
    if (edit.title.trim().length < 3 || edit.body.trim().length < 20)
      { toast.error("Informe um título e um texto com pelo menos 20 caracteres."); return; }
    setBusy(true);
    const { error } = await supabase.rpc("admin_save_terms", {
      _id: edit.id as string,
      _audience: edit.audience,
      _title: edit.title,
      _summary: edit.summary,
      _body: edit.body,
      _requires_reacceptance: edit.requires,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Rascunho salvo. Publique quando estiver pronto.");
    setEdit(null);
    refresh();
  }

  async function publish(id: string, version: number, requires: boolean) {
    const msg = requires
      ? `Publicar a versão ${version}? Todas as pessoas deste perfil precisarão aceitar novamente.`
      : `Publicar a versão ${version}? Como é uma alteração não relevante, quem já aceitou não precisará aceitar de novo.`;
    if (!window.confirm(msg)) return;
    const { error } = await supabase.rpc("admin_publish_terms", { _id: id });
    if (error) { toast.error(error.message); return; }
    toast.success(`Versão ${version} publicada.`);
    refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="admin-title">Termos de uso</h1>
          <p className="admin-muted">Edite, versione e publique os termos de cada perfil. Toda alteração fica na auditoria.</p>
        </div>
        <Button
          onClick={() => {
            const base = list.find((d) => d.status === "published") ?? list[0];
            setEdit({
              id: null,
              audience,
              title: base?.title ?? "",
              summary: base?.summary ?? "",
              body: base?.body ?? "",
              requires: true,
            });
          }}
        >
          <FilePlus2 /> Nova versão
        </Button>
      </div>
      <div className="segmented my-4">
        {audiences.map((a) => (
          <Button key={a} variant="ghost" className={audience === a ? "selected" : ""} onClick={() => setAudience(a)}>
            {audienceLabel[a]}
          </Button>
        ))}
      </div>
      {docs.isLoading ? (
        <LoaderCircle className="animate-spin" />
      ) : docs.error ? (
        <p className="admin-error">{docs.error.message}</p>
      ) : (
        <div className="admin-panel p-0 overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Versão</th>
                <th>Título</th>
                <th>Situação</th>
                <th>Novo aceite</th>
                <th>Publicada em</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.id}>
                  <td>{d.version}</td>
                  <td>{d.title}</td>
                  <td>{statusLabel[d.status] ?? d.status}</td>
                  <td>{d.requires_reacceptance ? "Sim" : "Não"}</td>
                  <td>{dateTime(d.published_at)}</td>
                  <td className="text-right">
                    {d.status === "draft" && (
                      <span className="inline-flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setEdit({ id: d.id, audience: d.audience, title: d.title, summary: d.summary, body: d.body, requires: d.requires_reacceptance })
                          }
                        >
                          Editar
                        </Button>
                        <Button size="sm" onClick={() => void publish(d.id, d.version, d.requires_reacceptance)}>
                          <Send /> Publicar
                        </Button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
          <DialogTitle>{edit?.id ? "Editar rascunho" : "Nova versão"} · {audienceLabel[edit?.audience ?? ""]}</DialogTitle>
          <DialogDescription>
            Use “## ” no início da linha para títulos e “- ” para itens. Versões publicadas não podem ser
            alteradas; crie uma nova versão.
          </DialogDescription>
          {edit && (
            <>
              <label className="field-label">
                Título
                <input className="field" maxLength={160} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
              </label>
              <label className="field-label">
                Resumo em destaque
                <textarea className="field min-h-16" maxLength={800} value={edit.summary} onChange={(e) => setEdit({ ...edit, summary: e.target.value })} />
              </label>
              <div className="flex gap-2">
                <Button size="sm" variant={preview ? "ghost" : "secondary"} onClick={() => setPreview(false)}>Texto</Button>
                <Button size="sm" variant={preview ? "secondary" : "ghost"} onClick={() => setPreview(true)}>Pré-visualizar</Button>
              </div>
              {preview ? (
                <div className="terms-scroll"><TermsBody body={edit.body} /></div>
              ) : (
                <textarea className="field min-h-80 font-mono text-xs" maxLength={60000} value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} />
              )}
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1" checked={edit.requires} onChange={(e) => setEdit({ ...edit, requires: e.target.checked })} />
                Alteração relevante: pedir novo aceite a todas as pessoas deste perfil quando publicar.
              </label>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setEdit(null)}>Cancelar</Button>
                <Button disabled={busy} onClick={() => void save()}>
                  {busy ? <LoaderCircle className="animate-spin" /> : <Save />} Salvar rascunho
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
