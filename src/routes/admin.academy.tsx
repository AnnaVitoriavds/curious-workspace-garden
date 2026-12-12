import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/components/conecta/use-staff";
import { canOpen } from "@/lib/conecta/admin";
import { pageHead } from "@/lib/conecta/meta";
import { GraduationCap, Plus, Trash2, Edit, Eye, EyeOff, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/academy")({
  head: () => pageHead("Gerenciar Cursos · Admin", "Cadastre e gerencie cursos, módulos e materiais do Conecta Academy."),
  component: AdminAcademy,
});

function AdminAcademy() {
  const staff = useStaff();
  const role = staff.data?.role ?? null;
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("tecnologia");
  const [level, setLevel] = useState("Iniciante");
  const [duration, setDuration] = useState(10);
  const [description, setDescription] = useState("");

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ["admin-academy-courses"],
    enabled: canOpen(role, "overview"),
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_courses").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createCourseMutation = useMutation({
    mutationFn: async (e: React.FormEvent) => {
      e.preventDefault();
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Math.random().toString(36).slice(2, 6);
      const { error } = await supabase.from("academy_courses").insert({
        title,
        slug,
        category,
        level,
        duration_hours: Number(duration),
        description,
        published: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setTitle("");
      setDescription("");
      void queryClient.invalidateQueries({ queryKey: ["admin-academy-courses"] });
      toast.success("Curso cadastrado com sucesso!");
    },
    onError: (err: any) => toast.error(err.message || "Erro ao cadastrar curso"),
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const { error } = await supabase.from("academy_courses").update({ published: !published }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-academy-courses"] });
      toast.success("Status do curso atualizado.");
    },
  });

  const deleteCourseMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_courses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-academy-courses"] });
      toast.success("Curso excluído.");
    },
  });

  if (!canOpen(role, "overview")) {
    return <div className="admin-panel">Acesso restrito a administradores.</div>;
  }

  return (
    <div className="space-y-6">
      <section className="admin-hero">
        <div>
          <h1>Gerenciar Conecta Academy</h1>
          <p>Cadastre novos cursos, edite conteúdos e controle a publicação na plataforma.</p>
        </div>
      </section>

      <section className="admin-panel space-y-4">
        <h2>Cadastrar Novo Curso</h2>
        <form onSubmit={(e) => createCourseMutation.mutate(e)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Título do Curso</label>
              <input
                className="field w-full"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Inteligência Artificial Avançada"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Categoria</label>
              <select className="field w-full" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="tecnologia">Tecnologia</option>
                <option value="programacao">Programação</option>
                <option value="inteligencia_artificial">Inteligência Artificial</option>
                <option value="marketing">Marketing</option>
                <option value="design">Design</option>
                <option value="carreira">Carreira</option>
                <option value="empreendedorismo">Empreendedorismo</option>
                <option value="financas">Finanças</option>
                <option value="gestao">Gestão</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Nível</label>
              <select className="field w-full" value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="Iniciante">Iniciante</option>
                <option value="Intermediário">Intermediário</option>
                <option value="Avançado">Avançado</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Carga Horária (Horas)</label>
              <input
                type="number"
                className="field w-full"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                min={1}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Descrição</label>
            <textarea
              className="field w-full h-24"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Resumo completo do curso..."
              required
            />
          </div>
          <Button type="submit" disabled={createCourseMutation.isPending} className="gap-2">
            <Plus size={16} /> Cadastrar Curso
          </Button>
        </form>
      </section>

      <section className="admin-panel space-y-4">
        <h2>Cursos Cadastrados ({courses.length})</h2>
        {isLoading ? (
          <p className="admin-muted">Carregando...</p>
        ) : courses.length === 0 ? (
          <p className="admin-muted">Nenhum curso cadastrado ainda.</p>
        ) : (
          <div className="space-y-3">
            {courses.map((course: any) => (
              <div key={course.id} className="p-4 rounded-2xl bg-muted/30 border border-border flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                    {course.category}
                  </span>
                  <h3 className="font-bold text-base mt-1">{course.title}</h3>
                  <p className="text-xs text-muted-foreground">{course.level} • {course.duration_hours}h • {course.published ? "Publicado" : "Arquivado"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => togglePublishMutation.mutate({ id: course.id, published: course.published })}
                  >
                    {course.published ? <EyeOff size={15} /> : <Eye size={15} />}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      if (confirm("Tem certeza que deseja excluir este curso?")) {
                        deleteCourseMutation.mutate(course.id);
                      }
                    }}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
