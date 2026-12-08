import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Send, LoaderCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { briefingTurn, type BriefingResult } from "@/lib/conecta/briefing.functions";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; content: string };

/** Conecta Briefing IA: a guided conversation that drafts the project brief for the hirer to review. */
export function BriefingAssistant({
  open,
  onOpenChange,
  onUse,
  initialText = "",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onUse: (r: BriefingResult) => void;
  /** Prefills the first message (e.g. from the dashboard search); the hirer still sends it. */
  initialText?: string;
}) {
  const ask = useServerFn(briefingTurn);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState(initialText);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<BriefingResult | null>(null);

  async function send(content: string) {
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setText("");
    setBusy(true);
    try {
      const r = await ask({ data: { messages: next.slice(-24) } });
      setLast(r);
      const reply = [r.message, ...r.questions.map((q) => `• ${q}`)].filter(Boolean).join("\n");
      setMessages((m) => [...m, { role: "assistant", content: reply || "Briefing pronto para revisão." }]);
    } catch (e) {
      setMessages(messages);
      setText(content);
      toast.error(e instanceof Error ? e.message : "A IA não respondeu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto">
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="text-primary" size={20} /> Conecta Briefing IA
        </DialogTitle>
        <DialogDescription>
          Conte com suas palavras o que você precisa. A IA faz perguntas e monta um briefing
          profissional para você revisar antes de publicar. Cada resposta usa 1 das suas 20 consultas
          diárias à IA.
        </DialogDescription>
        <div className="briefing-chat" aria-live="polite">
          {!messages.length && (
            <p className="briefing-hint">
              Exemplo: “Preciso de um aplicativo para minha empresa” ou “Quero reformar o banheiro do
              meu apartamento em Águas Claras”.
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`briefing-bubble ${m.role}`}>
              {m.content}
            </div>
          ))}
          {busy && (
            <div className="briefing-bubble assistant">
              <LoaderCircle className="animate-spin" size={16} />
            </div>
          )}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim().length >= 2 && !busy) void send(text.trim());
          }}
        >
          <textarea
            className="field min-h-16 flex-1"
            value={text}
            maxLength={4000}
            aria-label="Sua resposta para a Briefing IA"
            placeholder="Escreva aqui…"
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" size="icon" disabled={busy || text.trim().length < 2} aria-label="Enviar">
            <Send />
          </Button>
        </form>
        {last && (
          <div className="flex flex-wrap gap-2">
            {!last.ready && (
              <Button variant="outline" disabled={busy} onClick={() => void send("Pode montar o briefing com o que já informei.")}>
                Montar briefing agora
              </Button>
            )}
            <Button
              disabled={busy}
              onClick={() => {
                onUse(last);
                onOpenChange(false);
              }}
            >
              <Check /> Usar este briefing no formulário
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
