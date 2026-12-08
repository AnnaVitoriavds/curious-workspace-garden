import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/conecta/meta";
import { authErrorMessage, passwordRule } from "@/lib/conecta/auth-forms";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => pageHead("Nova senha", "Crie uma nova senha para sua conta CONECTA IA."),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && isRecovery)) setReady(true);
    });
    void supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = passwordRule.safeParse(password);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Senha inválida.");
    if (password !== confirm) return setError("As senhas não conferem.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(authErrorMessage(error));
    toast.success("Senha atualizada.");
    void navigate({ to: "/" });
  }
  return (
    <div className="auth-page single">
      <section className="auth-main">
        <div className="auth-panel">
          <span className="tool-icon lavender mb-3">
            <KeyRound />
          </span>
          <h1>Criar nova senha</h1>
          {!ready ? (
            <p className="auth-sub">
              Abra esta página pelo link enviado ao seu e-mail. Se o link expirou, peça outro em
              “Esqueci minha senha”.
            </p>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-3">
              <label className="field-label">
                Nova senha
                <input
                  className="field"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <label className="field-label">
                Confirmar nova senha
                <input
                  className="field"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </label>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" className="h-11" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : null}
                Salvar nova senha
              </Button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
