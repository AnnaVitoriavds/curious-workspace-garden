import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/conecta/session";
import { pageHead } from "@/lib/conecta/meta";
import { GraduationCap, CheckCircle2, PlayCircle, FileText, Download, Award, ArrowLeft, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/academy/curso/$id")({
  head: ({ params }) => pageHead("Detalhes do Curso", "Aprenda com aulas práticas, materiais e exercícios."),
  component: CourseDetail,
});

function CourseDetail() {
  const { id } = Route.useParams();
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [selectedLesson, setSelectedLesson] = useState<any>(null);
  const [quizAnswer, setQuizAnswer] = useState<string>("");
  const [quizResult, setQuizResult] = useState<string | null>(null);

  const { data: course, isLoading: loadingCourse } = useQuery({
    queryKey: ["academy-course", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_courses").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: modules = [] } = useQuery({
    queryKey: ["academy-modules", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("academy_modules")
        .select("*, academy_lessons(*)")
        .eq("course_id", id)
        .order("position");
      if (error) throw error;
      return data;
    },
  });

  const { data: progress = [] } = useQuery({
    queryKey: ["academy-progress", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_progress").select("lesson_id, completed").eq("user_id", user!.id);
      if (error) throw error;
      return data;
    },
  });

  const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.lesson_id));

  // Auto select first lesson if none selected
  const allLessons = modules.flatMap((m: any) => m.academy_lessons || []);
  const currentLesson = selectedLesson || allLessons[0];

  const toggleProgressMutation = useMutation({
    mutationFn: async ({ lessonId, completed }: { lessonId: string; completed: boolean }) => {
      if (!user) throw new Error("Faça login para salvar seu progresso.");
      const { error } = await supabase
        .from("academy_progress")
        .upsert({ user_id: user.id, lesson_id: lessonId, completed, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["academy-progress"] });
      toast.success("Progresso atualizado com sucesso!");
    },
    onError: (err: any) => toast.error(err.message || "Erro ao salvar progresso"),
  });

  const generateCertificateMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Faça login");
      const { data, error } = await supabase
        .from("academy_certificates")
        .insert({ user_id: user.id, course_id: id })
        .select()
        .single();
      if (error) {
        if (error.code === "23505") {
          toast.info("Você já possui o certificado deste curso!");
          return;
        }
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      toast.success("Parabéns! Certificado emitido com sucesso!");
      void queryClient.invalidateQueries({ queryKey: ["academy-certificates"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (loadingCourse) return <div className="p-8 text-center">Carregando curso…</div>;
  if (!course) return <div className="p-8 text-center">Curso não encontrado.</div>;

  const totalLessonsCount = allLessons.length;
  const completedCount = allLessons.filter((l: any) => completedIds.has(l.id)).length;
  const percentComplete = totalLessonsCount ? Math.round((completedCount / totalLessonsCount) * 100) : 0;

  return (
    <div className="cx-dash space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/academy" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft size={15} /> Voltar para o Academy
        </Link>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-xs text-muted-foreground block">Seu Progresso</span>
            <strong className="text-emerald-400 text-sm">{percentComplete}% concluído</strong>
          </div>
          {percentComplete === 100 && (
            <Button size="sm" onClick={() => generateCertificateMutation.mutate()} className="gap-2">
              <Award size={16} /> Emitir Certificado
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Lesson View */}
        <div className="lg:col-span-2 space-y-6">
          {currentLesson ? (
            <div className="bg-card border border-border rounded-3xl p-6 space-y-6 shadow-xl">
              <div>
                <span className="text-xs uppercase font-bold text-emerald-500 tracking-wider">{course.title}</span>
                <h2 className="text-2xl font-bold mt-1">{currentLesson.title}</h2>
              </div>

              {/* Video Player or embed */}
              {currentLesson.video_url ? (
                <div className="aspect-video w-full rounded-2xl bg-black overflow-hidden relative">
                  <iframe
                    src={currentLesson.video_url}
                    title={currentLesson.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="aspect-video w-full rounded-2xl bg-muted/30 flex flex-col items-center justify-center text-muted-foreground">
                  <PlayCircle size={48} className="mb-2 opacity-50" />
                  <p>Conteúdo em texto e materiais de apoio</p>
                </div>
              )}

              {/* Content description */}
              <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed text-muted-foreground">
                <p>{currentLesson.content || "Acompanhe a videoaula e explore os materiais complementares abaixo."}</p>
              </div>

              {/* Resources / PDFs / Links */}
              {currentLesson.resources && currentLesson.resources.length > 0 && (
                <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-3">
                  <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-2">
                    <FileText size={15} /> Materiais e Apostilas para Download
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {currentLesson.resources.map((res: any, idx: number) => (
                      <a
                        key={idx}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-background border border-border text-xs font-medium hover:border-emerald-500 transition-colors"
                      >
                        <Download size={14} className="text-emerald-500" /> {res.title || `Material ${idx + 1}`}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Quiz / Exercise */} 
              {currentLesson.exercise && currentLesson.exercise.question && (
                <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 space-y-3">
                  <h4 className="font-bold text-sm flex items-center gap-2 text-emerald-400">
                    <HelpCircle size={16} /> Quiz / Exercício de Fixação
                  </h4>
                  <p className="text-sm font-medium">{currentLesson.exercise.question}</p>
                  <div className="space-y-2">
                    {currentLesson.exercise.options?.map((opt: string, i: number) => (
                      <label key={i} className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg bg-background/50 hover:bg-background">
                        <input
                          type="radio"
                          name="quiz"
                          value={opt}
                          checked={quizAnswer === opt}
                          onChange={() => {
                            setQuizAnswer(opt);
                            setQuizResult(null);
                          }}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!quizAnswer) return;
                      const correct = quizAnswer === currentLesson.exercise.correct;
                      setQuizResult(correct ? "Correto! Parabéns." : "Incorreto. Tente novamente.");
                    }}
                  >
                    Responder Quiz
                  </Button>
                  {quizResult && (
                    <p className={`text-xs font-bold ${quizResult.startsWith("Correto") ? "text-emerald-400" : "text-red-400"}`}>
                      {quizResult}
                    </p>
                  )}
                </div>
              )}

              {/* Complete button */}
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <Button
                  variant={completedIds.has(currentLesson.id) ? "outline" : "default"}
                  onClick={() => toggleProgressMutation.mutate({ lessonId: currentLesson.id, completed: !completedIds.has(currentLesson.id) })}
                  className="gap-2"
                >
                  <CheckCircle2 size={16} className={completedIds.has(currentLesson.id) ? "text-emerald-500" : ""} />
                  {completedIds.has(currentLesson.id) ? "Aula Concluída ✓" : "Marcar como Concluída"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-card rounded-3xl border border-border">Selecione uma aula ao lado.</div>
          )}
        </div>

        {/* Modules & Lessons Sidebar */}
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-3xl p-5 space-y-4">
            <h3 className="font-bold text-base">Módulos do Curso</h3>
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
              {modules.map((mod: any, mIdx: number) => (
                <div key={mod.id} className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Módulo {mIdx + 1}: {mod.title}
                  </h4>
                  <div className="space-y-1">
                    {mod.academy_lessons?.map((lesson: any) => {
                      const isSelected = currentLesson?.id === lesson.id;
                      const isDone = completedIds.has(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          onClick={() => {
                            setSelectedLesson(lesson);
                            setQuizAnswer("");
                            setQuizResult(null);
                          }}
                          className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-medium text-left transition-all ${
                            isSelected ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : "bg-muted/40 hover:bg-muted text-foreground"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <PlayCircle size={14} className={isSelected ? "text-emerald-400" : "text-muted-foreground"} />
                            <span className="truncate">{lesson.title}</span>
                          </span>
                          {isDone && <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
