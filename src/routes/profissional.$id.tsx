import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MapPin, UserRound, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/conecta/meta";
import { money } from "@/lib/conecta/pricing";
import { intentLabel } from "@/lib/conecta/avatar";
import { PersonAvatar } from "@/components/conecta/person-avatar";
import { ProfileCover, GalleryImage } from "@/components/conecta/profile-cover";

export const Route = createFileRoute("/profissional/$id")({
  head: () => pageHead("Perfil profissional", "Perfil público de um profissional da CONECTA IA."),
  component: PublicProfile,
});

function PublicProfile() {
  const { id } = Route.useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["public-profile", id],
    queryFn: async () => {
      const [p, items] = await Promise.all([
        supabase.from("profiles").select("id,name,title,bio,location,skills,hourly_rate,available,avatar_path,cover_path,service_intent,is_public").eq("id", id).maybeSingle(),
        supabase.from("portfolio_items").select("*").eq("user_id", id).order("created_at", { ascending: false }),
      ]);
      if (p.error) throw p.error;
      return { profile: p.data, items: items.data ?? [] };
    },
  });

  if (isLoading) return <p>Carregando perfil…</p>;
  if (error || !data?.profile)
    return (
      <div className="market-empty">
        <span className="empty-symbol"><UserRound size={34} /></span>
        <h2>Perfil não encontrado ou não está público.</h2>
        <Button asChild><Link to="/match">Encontrar profissionais</Link></Button>
      </div>
    );
  const p = data.profile;
  const works = data.items.filter((i) => i.kind === "project" || i.kind === "work");
  const academy = data.items.filter((i) => i.kind === "course" || i.kind === "certificate");
  return (
    <div className="grid gap-6">
      <div>
        <ProfileCover path={p.cover_path} />
        <div className="-mt-12 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 px-4">
          <PersonAvatar className="profile-avatar mb-0! ring-4 ring-background" name={p.name} path={p.avatar_path} fallback={<UserRound size={34} />} />
          <div className="min-w-0 pt-14">
            <h1 className="truncate text-2xl font-semibold">{p.name || "Profissional"}</h1>
            <p className="truncate text-muted-foreground">{p.title}</p>
          </div>
        </div>
        {!p.is_public && (
          <p className="form-note mt-3 px-4">Seu perfil está oculto. Só você vê esta página até torná-lo público no seu perfil.</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2 px-4 text-sm">
        {p.location && <span className="muted-chip"><MapPin size={14} /> {p.location}</span>}
        {intentLabel(p.service_intent) && <span className="muted-chip">{intentLabel(p.service_intent)}</span>}
        {p.available && <span className="muted-chip"><BadgeCheck size={14} /> Disponível</span>}
        {Number(p.hourly_rate) > 0 && <span className="muted-chip">{money(Number(p.hourly_rate))}/hora</span>}
      </div>
      {p.bio && (
        <section className="profile-form">
          <h2 className="mb-2 text-xl font-semibold">Sobre</h2>
          <p className="whitespace-pre-wrap">{p.bio}</p>
        </section>
      )}
      {p.skills.length > 0 && (
        <section className="profile-form">
          <h2 className="mb-2 text-xl font-semibold">Habilidades</h2>
          <div className="skill-tags">{p.skills.map((s) => <span key={s}>{s}</span>)}</div>
        </section>
      )}
      <section className="profile-form">
        <h2 className="mb-3 text-xl font-semibold">Galeria de trabalhos</h2>
        {works.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ainda não há trabalhos publicados.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="gallery">
            {works.map((w) => (
              <article key={w.id} className="grid gap-2 rounded-xl border border-border p-3">
                <GalleryImage path={w.image_path} alt={w.title} />
                <h3 className="font-semibold">{w.title}</h3>
                <p className="text-xs text-muted-foreground">{[w.institution, w.year].filter(Boolean).join(" · ")}</p>
                {w.description && <p className="text-sm">{w.description}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
      {academy.length > 0 && (
        <section className="profile-form">
          <h2 className="mb-3 text-xl font-semibold">Academy: cursos e certificados</h2>
          <ul className="grid gap-2">
            {academy.map((a) => (
              <li key={a.id} className="rounded-xl border border-border p-3">
                <p className="font-medium">{a.title}</p>
                <p className="text-xs text-muted-foreground">{[a.institution, a.year].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ul>
          <p className="form-note mt-2">Certificados informados pelo profissional, sem selo de verificação.</p>
        </section>
      )}
    </div>
  );
}
