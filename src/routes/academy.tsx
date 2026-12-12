import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/conecta/meta";
import { GraduationCap, Award, BookOpen, Sparkles, CheckCircle2, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/academy")({
  head: () => pageHead("Conecta Academy", "Aprenda, desenvolva suas habilidades e conquiste novas oportunidades com cursos e trilhas de alta performance."),
  component: AcademyPage,
});

const categories = [
  { key: "all", label: "Todas" },
  { key: "tecnologia", label: "Tecnologia" },
  { key: "programacao", label: "Programação" },
  { key: "inteligencia_artificial", label: "Inteligência Artificial" },
  { key: "marketing", label: "Marketing" },
  { key: "design", label: "Design" },
  { key: "carreira", label: "Carreira" },
  { key: "empreendedorismo", label: "Empreendedorismo" },
  { key: "financas", label: "Finanças" },
  { key: "gestao", label: "Gestão" },
];

function AcademyPage() {
  const [cat, setCat] = React.useState("all");

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ["academy-courses", cat],
    queryFn: async () => {
      let q = supabase.from("academy_courses").select("*").eq("published", true);
      if (cat !== "all") q = q.eq("category", cat);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="cx-dash space-y-8">
      <section className="cx-hero relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900/40 to-background p-8 border border-emerald-500/20">
        <div className="max-w-2xl space-y-4">
          <span className="cx-kicker inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
            <Sparkles size={14} /> CONECTA ACADEMY • Educação Premium
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-foreground">
            Aprenda. Desenvolva suas habilidades. <em>Conquiste novas oportunidades.</em>
          </h1>
          <p className="text-muted-foreground">
            Trilhas completas, videoaulas, apostilas, exercícios práticos e certificados profissionais reconhecidos no mercado.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild size="lg" className="gap-2">
              <Link to="/academy/certificados">
                <Award size={18} /> Meus Certificados
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 pb-2 border-b border-border">
        {categories.map((c) => (
          <button
            key={c.key}
            onClick={() => setCat(c.key)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
              cat === c.key ? "bg-emerald-500 text-emerald-950 font-bold shadow-lg shadow-emerald-500/20" : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-muted/30 animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-16 bg-muted/20 rounded-3xl border border-dashed border-border">
          <GraduationCap size={40} className="mx-auto text-muted-foreground mb-3 opacity-60" />
          <h3 className="font-bold text-lg">Nenhum curso encontrado nesta categoria</h3>
          <p className="text-sm text-muted-foreground mt-1">Novos conteúdos são adicionados frequentemente pela nossa curadoria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <Link
              key={course.id}
              to="/academy/curso/$id"
              params={{ id: course.id }}
              className="group flex flex-col justify-between rounded-3xl border border-border bg-card p-6 transition-all hover:border-emerald-500/50 hover:shadow-xl hover:-translate-y-1"
            >
              <div>
                <div className="h-40 rounded-2xl bg-gradient-to-tr from-emerald-950 to-emerald-900/60 mb-4 flex items-center justify-center relative overflow-hidden">
                  {course.cover_image ? (
                    <img src={course.cover_image} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <GraduationCap size={48} className="text-emerald-400/40 group-hover:scale-110 transition-transform" />
                  )}
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    {course.category.replace("_", " ")}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  <span className="px-2 py-0.5 rounded bg-muted font-medium">{course.level}</span>
                  <span>•</span>
                  <span>{course.duration_hours}h de carga horária</span>
                </div>
                <h3 className="text-lg font-bold group-hover:text-emerald-500 transition-colors line-clamp-2">
                  {course.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                  {course.description}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between pt-4 border-t border-border/60 text-xs font-semibold text-emerald-500">
                <span className="flex items-center gap-1.5">
                  <PlayCircle size={15} /> Acessar aulas
                </span>
                <span className="text-muted-foreground group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
