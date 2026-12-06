import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ServiceIntentPicker } from "./service-intent-picker";
import { serviceIntent, pendingIntentKey, type ServiceIntent } from "@/lib/conecta/service-intent";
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
  async function login(provider: "google" | "lovable") {
    if (!intent) return;
    setBusy(true);
    try {
      sessionStorage.setItem(pendingIntentKey, intent);
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) toast.error("Não foi possível entrar. Tente novamente.");
    } catch {
      toast.error("Não foi possível abrir o acesso à sua conta.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <SessionContext.Provider value={{ user, loading, signIn: () => setOpen(true) }}>
      {children}
      <Dialog
        open={open || (!loading && !!user && !serviceIntent(user.user_metadata["service_intent"]))}
        onOpenChange={setOpen}
      >
        <DialogContent className="max-w-sm">
          <div className="brand-icon mx-auto mb-2">c</div>
          <DialogTitle className="text-center text-xl">
            {user ? "Qual é seu objetivo?" : "Sua próxima conexão começa aqui"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {user
              ? "Escolha seu objetivo profissional. Você pode alterá-lo no seu perfil."
              : "Entre na CONECTA IA para encontrar profissionais ou oferecer seus serviços."}
          </DialogDescription>
          <ServiceIntentPicker value={intent} onChange={setIntent} disabled={busy} />
          {user ? (
            <Button
              className="h-11 w-full"
              disabled={busy || !intent}
              onClick={() => {
                if (intent) void saveIntent(intent);
              }}
            >
              {busy ? "Salvando…" : "Continuar"}
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                className="google-button mt-4 h-11 w-full"
                disabled={busy || !intent}
                onClick={() => login("google")}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continuar com Google
              </Button>
              <Button
                variant="outline"
                className="h-11 w-full"
                disabled={busy || !intent}
                onClick={() => login("lovable")}
              >
                <LovableMark />
                Continuar com Lovable
              </Button>
            </>
          )}
          <p className="text-center text-xs text-muted-foreground">
            Seu perfil permanece privado até você decidir publicá-lo.
          </p>
        </DialogContent>
      </Dialog>
    </SessionContext.Provider>
  );
}
