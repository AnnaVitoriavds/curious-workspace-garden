import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { BrandMark } from "./brand-mark";
import { ServiceIntentPicker } from "./service-intent-picker";
import { serviceIntent, pendingIntentKey, type ServiceIntent } from "@/lib/conecta/service-intent";
import { enforceRememberChoice } from "@/lib/conecta/remember";
import { TermsGate } from "./terms-gate";
const SessionContext = createContext<{ user: User | null; loading: boolean; signIn: () => void }>({
  user: null,
  loading: true,
  signIn: () => {},
});
export const useSession = () => useContext(SessionContext);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [intent, setIntent] = useState<ServiceIntent | null>(null);
  const pendingAttempt = useRef<string | null>(null);
  const queryClient = useQueryClient();
  const router = useRouter();
  useEffect(() => {
    let live = true;
    void enforceRememberChoice();
    supabase.auth.getUser().then(({ data }) => {
      if (live) {
        setUser(data.user);
        setLoading(false);
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") {
        setUser(session?.user ?? null);
        setLoading(false);
        return;
      }
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      setUser(session?.user ?? null);
      if (event === "SIGNED_IN") setOpen(false);
      if (event === "SIGNED_OUT") queryClient.clear();
      else queryClient.invalidateQueries();
      router.invalidate();
    });
    return () => {
      live = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router]);
  async function saveIntent(value: ServiceIntent) {
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.updateUser({ data: { service_intent: value } });
      if (error) throw error;
      setUser(data.user);
      // Display-only mirror so conversation partners see "prestador" or "contratante".
      await supabase.from("profiles").update({ service_intent: value }).eq("id", data.user.id);
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["pending-terms"] });
      sessionStorage.removeItem(pendingIntentKey);
      setOpen(false);
    } catch {
      setOpen(true);
      toast.error("Não foi possível salvar sua escolha. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!user) {
      pendingAttempt.current = null;
      return;
    }
    const saved = serviceIntent(user.user_metadata["service_intent"]);
    let pending: ServiceIntent | null = null;
    try {
      pending = serviceIntent(sessionStorage.getItem(pendingIntentKey));
    } catch {
      // Storage may be unavailable; the signed-in choice remains available.
    }
    setIntent(pending ?? saved);
    if (pending && pendingAttempt.current !== user.id) {
      pendingAttempt.current = user.id;
      void saveIntent(pending);
    }
  }, [user?.id]);
  return (
    <SessionContext.Provider value={{ user, loading, signIn: () => void router.navigate({ to: "/entrar" }) }}>
      {children}
      <Dialog
        open={!loading && !!user && (open || !serviceIntent(user.user_metadata["service_intent"]))}
        onOpenChange={setOpen}
      >
        <DialogContent className="max-w-sm">
          <div className="mx-auto mb-2"><BrandMark size={48} /></div>
          <DialogTitle className="text-center text-xl">
            Qual é seu objetivo?
          </DialogTitle>
          <DialogDescription className="text-center">
            Escolha seu objetivo profissional. Você pode alterá-lo no seu perfil.
          </DialogDescription>
          <ServiceIntentPicker multiple value={intent ? [intent] : []} onChange={(vals) => setIntent(vals[0] ?? null)} disabled={busy} />
          <Button
            className="h-11 w-full"
            disabled={busy || !intent}
            onClick={() => {
              if (intent) void saveIntent(intent);
            }}
          >
            {busy ? "Salvando…" : "Continuar"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Seu perfil permanece privado até você decidir publicá-lo.
          </p>
        </DialogContent>
      </Dialog>
      {!loading && user && serviceIntent(user.user_metadata["service_intent"]) && <TermsGate user={user} />}
    </SessionContext.Provider>
  );
}
