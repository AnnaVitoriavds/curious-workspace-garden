import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { ShieldCheck, LoaderCircle } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { serviceIntent } from "@/lib/conecta/service-intent";
import { TermsBody, dateTime } from "./terms-body";
import { toast } from "sonner";

/** Asks for the current terms version of the person's objective until they accept it. */
export function TermsGate({ user }: { user: User | null }) {
  const qc = useQueryClient();
  const path = useLocation().pathname;
  const intent = user ? serviceIntent(user.user_metadata["service_intent"]) : null;
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data } = useQuery({
    queryKey: ["pending-terms", user?.id, intent],
    enabled: !!user && !!intent,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("pending_terms");
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  if (!user || !data || path === "/redefinir-senha") return null;

  async function accept() {
    if (!data || !checked) return;
    setBusy(true);
    const { error } = await supabase.rpc("accept_terms", { _document_id: data.id });
    setBusy(false);
    if (error) {
      toast.error(error.message.startsWith("Esta versão") ? error.message : "Não foi possível registrar o aceite.");
      void qc.invalidateQueries({ queryKey: ["pending-terms"] });
      return;
    }
    setChecked(false);
    void qc.invalidateQueries({ queryKey: ["pending-terms"] });
    void qc.invalidateQueries({ queryKey: ["terms-acceptances"] });
    toast.success("Aceite registrado. Você pode consultar os termos quando quiser.");
  }

  return (
    <Dialog open>
      <DialogContent
        className="max-w-2xl max-h-[92vh] overflow-y-auto [&>button:last-child]:hidden"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <div className="terms-hero">
          <ShieldCheck />
          <span>
            {data.previously_accepted ? "Os termos foram atualizados" : "Antes de começar"} · versão {data.version}
          </span>
        </div>
        <DialogTitle className="text-xl">{data.title}</DialogTitle>
        {data.summary && <DialogDescription className="terms-summary">{data.summary}</DialogDescription>}
        <div className="terms-scroll">
          <TermsBody body={data.body} />
        </div>
        <p className="text-xs text-muted-foreground">
          Publicado em {dateTime(data.published_at)}. Seu aceite fica registrado com data, horário e
          versão, e pode ser consultado em{" "}
          <Link to="/termos" className="underline">
            Termos de uso
          </Link>
          .
        </p>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          Li e aceito o {data.title.toLowerCase()} (versão {data.version}).
        </label>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => void supabase.auth.signOut()}>
            Sair
          </Button>
          <Button disabled={!checked || busy} onClick={() => void accept()}>
            {busy && <LoaderCircle className="animate-spin" />}
            Aceitar e continuar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
