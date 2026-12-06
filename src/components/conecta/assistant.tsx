import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles, ArrowUp, History, Plus, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "./session";
import { askConecta } from "@/lib/conecta/ai.functions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
export type Tool =
  "Assistente" | "Price" | "Briefing" | "Proposta" | "Negocia" | "Analisa" | "Carreira" | "Project";
export function Assistant({
  tool = "Assistente",
  compact = false,
}: {
  tool?: Tool;
  compact?: boolean;
}) {
  const { user, signIn } = useSession();
  const ask = useServerFn(askConecta);
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [save, setSave] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const identity = useRef(user?.id);
  identity.current = user?.id;
  useEffect(() => {
    setMessages([]);
    setConversationId(undefined);
    setHistoryOpen(false);
    setBusy(false);
  }, [user?.id]);
  const { data: history = [] } = useQuery({
    queryKey: ["conversations", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_conversations")
        .select("id,title,tool")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });
  async function send() {
    if (!user) {
      signIn();
      return;
    }
    if (input.trim().length < 3) return;
    setBusy(true);
    const prompt = input;
    const owner = user.id;
    try {
      const result = await ask({
        data: {
          tool,
          message: prompt,
          saveHistory: save,
          ...(save && conversationId ? { conversationId } : {}),
        },
      });
      if (identity.current !== owner) return;
      setMessages((m) => [
        ...m,
        { role: "user", content: prompt },
        {
          role: "assistant",
          content:
            result.answer +
            (result.limitations.length ? "\n\nLimitações: " + result.limitations.join(" ") : ""),
        },
      ]);
      setInput("");
      if (result.conversationId) setConversationId(result.conversationId);
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível concluir a consulta.");
    } finally {
      setBusy(false);
    }
  }
  async function openConversation(id: string) {
    const owner = identity.current;
    const { data, error } = await supabase
      .from("ai_messages")
      .select("role,content")
      .eq("conversation_id", id)
      .order("created_at");
    if (identity.current !== owner) return;
    if (error) {
      toast.error("Não foi possível abrir o histórico.");
      return;
    }
    setConversationId(id);
    setMessages(data ?? []);
    setHistoryOpen(false);
  }
  return (
    <section className={`assistant-panel ${compact ? "compact" : ""}`}>
      <div className="assistant-title">
        <span className="tool-icon lavender">
          <Sparkles size={20} />
        </span>
        <div>
          <h3>{tool === "Assistente" ? "O que vamos conquistar hoje?" : `Conecta ${tool} IA`}</h3>
          <p>Uma nova perspectiva para seu próximo passo.</p>
        </div>
        <div className="ml-auto flex">
          <Button
            variant="ghost"
            size="icon"
            title="Nova conversa"
            aria-label="Nova conversa"
            onClick={() => {
              setMessages([]);
              setConversationId(undefined);
            }}
          >
            <Plus />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Histórico"
            aria-label="Histórico"
            onClick={() => {
              if (!user) signIn();
              else setHistoryOpen((v) => !v);
            }}
          >
            <History />
          </Button>
        </div>
      </div>
      {historyOpen && (
        <div className="history-list">
          {history.length ? (
            history.map((c) => (
              <Button
                key={c.id}
                variant="ghost"
                className="justify-start whitespace-normal h-auto"
                onClick={() => openConversation(c.id)}
              >
                {c.title}
              </Button>
            ))
          ) : (
            <p>Nenhuma conversa salva ainda.</p>
          )}
        </div>
      )}
      {messages.length > 0 && (
        <div className="message-list">
          {messages.map((m, i) => (
            <div key={i} className={`message ${m.role}`}>
              <strong>{m.role === "user" ? "Você" : "CONECTA IA"}</strong>
              <p>{m.content}</p>
            </div>
          ))}
        </div>
      )}
      {!compact && !messages.length && (
        <p className="assistant-welcome">
          Olá! Sou a inteligência da Conecta IA. Posso ajudar você a encontrar oportunidades,
          precificar projetos, contratar profissionais e desenvolver sua carreira. Como posso ajudar
          hoje?
        </p>
      )}
      <div className="prompt-box">
        <textarea
          value={input}
          maxLength={6000}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            tool === "Price"
              ? "Descreva seu projeto e os custos que você já conhece..."
              : "Conte seu objetivo. Vamos encontrar o próximo passo."
          }
          aria-label="Mensagem para a IA"
        />
        <Button
          size="icon"
          aria-label="Enviar mensagem"
          disabled={busy || input.trim().length < 3}
          onClick={send}
        >
          {busy ? <LoaderCircle className="animate-spin" /> : <ArrowUp />}
        </Button>
      </div>
      <div className="assistant-foot">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={save}
            onChange={(e) => {
              setSave(e.target.checked);
              if (!e.target.checked) setConversationId(undefined);
            }}
          />
          Salvar histórico privado
        </label>
        <span>
          {busy ? "Preparando sua resposta…" : "IA pode cometer erros. Revise as recomendações."}
        </span>
      </div>
    </section>
  );
}
