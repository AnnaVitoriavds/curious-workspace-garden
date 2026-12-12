import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { UserRound, Save, ShieldCheck, Camera, Trash2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/conecta/session";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/conecta/meta";
import { toast } from "sonner";
import { ServiceIntentPicker } from "@/components/conecta/service-intent-picker";
import { serviceIntent, type ServiceIntent } from "@/lib/conecta/service-intent";
import { RegionSelect } from "@/components/conecta/region-select";
import { Portfolio } from "@/components/conecta/portfolio";
import { PersonAvatar } from "@/components/conecta/person-avatar";
import { ProfileCover } from "@/components/conecta/profile-cover";
import { avatarBucket, avatarError, avatarPathFor } from "@/lib/conecta/avatar";
export const Route = createFileRoute("/perfil")({
  head: () =>
    pageHead(
      "Meu perfil",
      "Suas competências, sua história e seus objetivos em um perfil profissional com privacidade sob seu controle.",
    ),
  component: ProfilePage,
});
const schema = z.object({
  name: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2).max(160),
  bio: z.string().max(2000),
  location: z.string().max(120),
  hourly_rate: z.number().min(0).max(100000),
});
function ProfilePage() {
  const { user, signIn } = useSession();
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", title: "", bio: "", location: "", hourly_rate: 0 });
  const [skills, setSkills] = useState("");
  const [visible, setVisible] = useState(false);
  const [available, setAvailable] = useState(true);
  const [busy, setBusy] = useState(false);
  const [intent, setIntent] = useState<ServiceIntent | null>(null);
  const [savingIntent, setSavingIntent] = useState(false);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    setIntent(serviceIntent(user?.user_metadata["service_intent"]));
  }, [user]);
  async function updateIntent() {
    if (!user || !intent) return;
    setSavingIntent(true);
    try {
      const { error } = await supabase.auth.updateUser({ data: { service_intent: intent } });
      if (error) throw error;
      await supabase.from("profiles").update({ service_intent: intent }).eq("id", user.id);
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Objetivo atualizado.");
    } catch {
      toast.error("Não foi possível atualizar seu objetivo.");
    } finally {
      setSavingIntent(false);
    }
  }
  const {
    data: profile,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name,
        title: profile.title,
        bio: profile.bio,
        location: profile.location,
        hourly_rate: profile.hourly_rate,
      });
      setSkills(profile.skills.join(", "));
      setVisible(profile.is_public);
      setAvailable(profile.available);
    } else {
      setForm({ name: "", title: "", bio: "", location: "", hourly_rate: 0 });
      setSkills("");
      setVisible(false);
      setAvailable(true);
    }
  }, [profile, user?.id]);
  async function changeCover(file: File | undefined) {
    if (!user || !file) return;
    const problem = avatarError(file);
    if (problem) { toast.error(problem); return; }
    setUploading(true);
    try {
      const path = avatarPathFor(user.id, file.type, Date.now()).replace("/avatar-", "/cover-");
      const up = await supabase.storage.from(avatarBucket).upload(path, file, { contentType: file.type });
      if (up.error) throw up.error;
      const { error } = await supabase.from("profiles").upsert({ id: user.id, cover_path: path }, { onConflict: "id" });
      if (error) throw error;
      const previous = profile?.cover_path;
      if (previous && previous !== path) await supabase.storage.from(avatarBucket).remove([previous]);
      toast.success("Capa atualizada.");
      void qc.invalidateQueries({ queryKey: ["profile", user.id] });
    } catch {
      toast.error("Não foi possível enviar a capa.");
    } finally {
      setUploading(false);
    }
  }
  async function changePhoto(file: File | undefined) {
    if (!user || !file) return;
    const problem = avatarError(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    setUploading(true);
    try {
      const path = avatarPathFor(user.id, file.type, Date.now());
      const up = await supabase.storage
        .from(avatarBucket)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw up.error;
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, avatar_path: path }, { onConflict: "id" });
      if (error) throw error;
      const previous = profile?.avatar_path;
      if (previous && previous !== path) await supabase.storage.from(avatarBucket).remove([previous]);
      toast.success("Foto de perfil atualizada.");
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["public-marketplace"] });
      qc.invalidateQueries({ queryKey: ["connections"] });
    } catch {
      toast.error("Não foi possível enviar a foto.");
    } finally {
      setUploading(false);
    }
  }
  async function removePhoto() {
    if (!user || !profile?.avatar_path) return;
    setUploading(true);
    const previous = profile.avatar_path;
    const { error } = await supabase
      .from("profiles")
      .update({ avatar_path: null })
      .eq("id", user.id);
    if (!error) await supabase.storage.from(avatarBucket).remove([previous]);
    setUploading(false);
    if (error) toast.error("Não foi possível remover a foto.");
    else {
      toast.success("Foto removida.");
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["public-marketplace"] });
      qc.invalidateQueries({ queryKey: ["connections"] });
    }
  }
  async function save() {
    if (!user) return;
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error("Preencha nome e título e revise os valores.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      ...parsed.data,
      skills: skills
        .split(",")
        .map((s) => s.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 30),
      is_public: visible,
      available,
      service_intent: serviceIntent(user.user_metadata["service_intent"]),
    });
    setBusy(false);
    if (error) toast.error("Não foi possível salvar o perfil.");
    else {
      toast.success("Perfil atualizado.");
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["public-marketplace"] });
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <UserRound size={14} /> SUA HISTÓRIA TEM VALOR
          </div>
          <h1>Meu perfil profissional</h1>
          <p>O que você sabe fazer pode ser exatamente o que alguém procura.</p>
        </div>
      </div>
      {user && (
        <section className="mb-6 space-y-4 border-b border-border pb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base">Modalidades ativas na sua conta</h3>
              <p className="text-xs text-muted-foreground">Você pode selecionar várias modalidades e alternar entre elas a qualquer momento.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => {
              const modal = document.getElementById("add-profile-modal");
              if (modal) modal.style.display = "block";
            }}>
              Adicionar outro perfil
            </Button>
          </div>
          <ServiceIntentPicker multiple value={intent ? [intent] : []} onChange={(vals) => setIntent(vals[0] ?? null)} disabled={savingIntent} />
          <Button variant="outline" disabled={savingIntent || !intent} onClick={updateIntent}>
            <Save /> {savingIntent ? "Salvando…" : "Salvar objetivo principal"}
          </Button>
        </section>
      )}
      {!user ? (
        <div className="auth-empty">
          <span className="tool-icon lavender">
            <UserRound />
          </span>
          <h2>Vamos apresentar seu talento?</h2>
          <p>Entre para criar seu perfil e escolher o que compartilhar.</p>
          <Button onClick={signIn}>Criar meu perfil</Button>
        </div>
      ) : isLoading ? (
        <p>Carregando seu perfil…</p>
      ) : error ? (
        <p className="text-destructive">
          Não foi possível carregar seu perfil. Atualize a página para tentar novamente.
        </p>
      ) : (
        <section className="profile-form">
          <div className="mb-4">
            <ProfileCover path={profile?.cover_path}>
              <Button asChild size="sm" variant="secondary" disabled={uploading}>
                <label className="cursor-pointer">
                  <Camera /> {profile?.cover_path ? "Trocar capa" : "Adicionar capa"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading}
                    onChange={(e) => { void changeCover(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link to="/profissional/$id" params={{ id: user.id }}>Ver meu perfil público</Link>
              </Button>
            </ProfileCover>
          </div>
          <div className="mb-8 flex flex-wrap items-center gap-4">
            <PersonAvatar
              className="profile-avatar mb-0!"
              name={form.name}
              path={profile?.avatar_path}
              fallback={<UserRound size={34} />}
            />
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" disabled={uploading}>
                <label className="cursor-pointer">
                  <Camera />
                  {uploading
                    ? "Enviando…"
                    : profile?.avatar_path
                      ? "Trocar foto"
                      : "Adicionar foto de perfil"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(e) => {
                      void changePhoto(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </Button>
              {profile?.avatar_path && (
                <Button variant="ghost" disabled={uploading} onClick={removePhoto}>
                  <Trash2 /> Remover foto
                </Button>
              )}
            </div>
            <p className="w-full text-xs text-muted-foreground">
              JPG, PNG ou WebP até 3 MB. Empresas podem usar o logotipo. Aparece no seu perfil público e para quem tem match, proposta ou conversa com você.
            </p>
          </div>
          <div className="field-grid">
            {[
              { key: "name" as const, label: "Nome profissional", max: 100 },
              { key: "title" as const, label: "Título profissional", max: 160 },
            ].map((f) => (
              <label className="field-label" key={f.key}>
                {f.label}
                <input
                  className="field"
                  value={form[f.key]}
                  maxLength={f.max}
                  onChange={(e) => setForm((v) => ({ ...v, [f.key]: e.target.value }))}
                />
              </label>
            ))}
            <label className="field-label">
              Cidade onde você atende
              <RegionSelect
                value={form.location}
                emptyLabel="Escolha sua cidade"
                onChange={(v) => setForm((f) => ({ ...f, location: v }))}
              />
            </label>
            <label className="field-label">
              Valor por hora (R$)
              <input
                className="field"
                type="number"
                min="0"
                max="100000"
                value={form.hourly_rate}
                onChange={(e) => setForm((v) => ({ ...v, hourly_rate: Number(e.target.value) }))}
              />
            </label>
          </div>
          <label className="field-label mt-5">
            Especialidades, separadas por vírgula
            <input
              className="field"
              value={skills}
              maxLength={2000}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Design de interfaces, React, gestão de projetos..."
            />
          </label>
          <label className="field-label mt-5">
            Sobre você
            <textarea
              className="field min-h-32"
              value={form.bio}
              maxLength={2000}
              onChange={(e) => setForm((v) => ({ ...v, bio: e.target.value }))}
            />
          </label>
          <div className="profile-toggles">
            <label>
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
              />
              Disponível para novas oportunidades
            </label>
            <label>
              <input
                type="checkbox"
                checked={visible}
                onChange={(e) => setVisible(e.target.checked)}
              />
              Tornar meu perfil público na comunidade
            </label>
          </div>
          <div className="privacy-note">
            <ShieldCheck size={18} />
            <p>
              Seu e-mail e suas conversas nunca aparecem no perfil público. Competências informadas
              não recebem selo de verificação automaticamente.
            </p>
          </div>
          <Button disabled={busy} onClick={save}>
            <Save />
            {busy ? "Salvando…" : "Salvar meu perfil"}
          </Button>
        </section>
      )}
      {user && !isLoading && !error && serviceIntent(user.user_metadata["service_intent"]) !== "hire" && (
        <Portfolio userId={user.id} />
      )}
    </>
  );
}
