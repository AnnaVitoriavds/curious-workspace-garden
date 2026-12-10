import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BriefcaseBusiness, GraduationCap, Award, FolderKanban, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { avatarBucket, avatarError, avatarPathFor } from "@/lib/conecta/avatar";
import { GalleryImage } from "@/components/conecta/profile-cover";

const kinds = [
  { key: "project", label: "Projeto realizado", icon: FolderKanban },
  { key: "work", label: "Trabalho já feito", icon: BriefcaseBusiness },
  { key: "course", label: "Curso", icon: GraduationCap },
  { key: "certificate", label: "Certificado", icon: Award },
] as const;
type Kind = (typeof kinds)[number]["key"];
const schema = z.object({
  title: z.string().trim().min(2, "Informe um título.").max(160),
  description: z.string().trim().max(1500),
  institution: z.string().trim().max(160),
  year: z.number().int().min(1950).max(2100).nullable(),
});

/** Portfolio and Academy section: past work, courses and certificates by the profile owner. */
export function Portfolio({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const key = ["portfolio", userId];
  const { data: items = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("portfolio_items")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const [kind, setKind] = useState<Kind>("project");
  const [form, setForm] = useState({ title: "", description: "", institution: "", year: "" });
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const academic = kind === "course" || kind === "certificate";
  async function add() {
    const parsed = schema.safeParse({ ...form, year: form.year ? Number(form.year) : null });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revise os dados.");
      return;
    }
    if (image) {
      const problem = avatarError(image);
      if (problem) { toast.error(problem); return; }
    }
    setBusy(true);
    let image_path: string | null = null;
    if (image && !academic) {
      const path = avatarPathFor(userId, image.type, Date.now()).replace("/avatar-", "/gallery-");
      const up = await supabase.storage.from(avatarBucket).upload(path, image, { contentType: image.type });
      if (up.error) { setBusy(false); toast.error("Não foi possível enviar a imagem."); return; }
      image_path = path;
    }
    const { error } = await supabase.from("portfolio_items").insert({ user_id: userId, kind, ...parsed.data, image_path });
    setBusy(false);
    if (error && image_path) await supabase.storage.from(avatarBucket).remove([image_path]);
    if (error) {
      toast.error(error.message.startsWith("Para sua segurança") || error.message.startsWith("Sua conta") ? error.message : "Não foi possível adicionar.");
      return;
    }
    setForm({ title: "", description: "", institution: "", year: "" });
    setImage(null);
    toast.success("Adicionado ao seu perfil.");
    void qc.invalidateQueries({ queryKey: key });
  }
  async function remove(id: string) {
    const img = items.find((i) => i.id === id)?.image_path;
    const { error } = await supabase.from("portfolio_items").delete().eq("id", id);
    if (error) toast.error("Não foi possível remover.");
    else {
      if (img) await supabase.storage.from(avatarBucket).remove([img]);
      void qc.invalidateQueries({ queryKey: key });
    }
  }
  const groups = [
    { title: "Projetos e trabalhos realizados", list: items.filter((i) => i.kind === "project" || i.kind === "work") },
    { title: "Academy: cursos e certificados", list: items.filter((i) => i.kind === "course" || i.kind === "certificate") },
  ];
  return (
    <section className="profile-form mt-6">
      <h2 className="text-xl font-semibold">Meus trabalhos e minha formação</h2>
      <p className="mb-5 text-sm text-muted-foreground">
        Mostre o que você já fez e onde estudou. Aparece no seu perfil público. Certificados são informados por você e não recebem selo de verificação.
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        {kinds.map((k) => (
          <Button key={k.key} size="sm" variant={kind === k.key ? "default" : "outline"} onClick={() => setKind(k.key)}>
            <k.icon /> {k.label}
          </Button>
        ))}
      </div>
      <div className="field-grid">
        <label className="field-label">
          {academic ? "Nome do curso ou certificado" : "Título do trabalho"}
          <input className="field" maxLength={160} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
        </label>
        <label className="field-label">
          {academic ? "Instituição" : "Cliente ou empresa (opcional)"}
          <input className="field" maxLength={160} value={form.institution} onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))} />
        </label>
        <label className="field-label">
          Ano
          <input className="field" type="number" min="1950" max="2100" value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))} />
        </label>
      </div>
      <label className="field-label mt-4">
        {academic ? "O que você aprendeu (opcional)" : "O que foi feito e o resultado"}
        <textarea className="field min-h-24" maxLength={1500} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
      </label>
      {!academic && (
        <label className="field-label mt-4">
          Imagem para a galeria (opcional, JPG, PNG ou WebP até 3 MB)
          <input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
        </label>
      )}
      <Button className="mt-4" disabled={busy} onClick={add}>
        <Plus /> {busy ? "Adicionando…" : "Adicionar"}
      </Button>
      {groups.map((g) => (
        <div key={g.title} className="mt-6">
          <h3 className="mb-2 font-semibold">{g.title}</h3>
          {g.list.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nada adicionado ainda.</p>
          ) : (
            <ul className="space-y-2">
              {g.list.map((i) => {
                const k = kinds.find((x) => x.key === i.kind);
                return (
                  <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-xl border border-border p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{i.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {k?.label}{i.institution ? ` · ${i.institution}` : ""}{i.year ? ` · ${i.year}` : ""}
                      </p>
                      {i.description && <p className="mt-1 text-sm">{i.description}</p>}
                      {i.image_path && <div className="mt-2 max-w-xs"><GalleryImage path={i.image_path} alt={i.title} /></div>}
                    </div>
                    <Button variant="ghost" size="icon" aria-label="Remover" onClick={() => void remove(i.id)}>
                      <Trash2 />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
