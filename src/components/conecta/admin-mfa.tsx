import { useEffect, useState, type ReactNode } from "react";
import { ShieldCheck, LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandMark } from "./brand-mark";

type Step =
  | { kind: "checking" }
  | { kind: "ready" }
  | { kind: "verify"; factorId: string }
  | { kind: "enroll"; factorId: string; qr: string; secret: string }
  | { kind: "error"; message: string };

/** Two-step verification is optional: only staff who turned it on must confirm the code. */
export function AdminMfaGate({ children }: { children: ReactNode }) {
  const [step, setStep] = useState<Step>({ kind: "checking" });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canEnroll, setCanEnroll] = useState(false);

  async function check() {
    setStep({ kind: "checking" });
    const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal.error)
      return setStep({ kind: "error", message: "Não foi possível verificar sua sessão." });
    if (aal.data.currentLevel === "aal2") { setCanEnroll(false); return setStep({ kind: "ready" }); }
    const factors = await supabase.auth.mfa.listFactors();
    if (factors.error)
      return setStep({
        kind: "error",
        message: "Não foi possível carregar seus fatores de segurança.",
      });
    const verified = factors.data.totp[0];
    if (verified) return setStep({ kind: "verify", factorId: verified.id });
    setCanEnroll(true);
    setStep({ kind: "ready" });
  }

  async function startEnroll() {
    setStep({ kind: "checking" });
    const factors = await supabase.auth.mfa.listFactors();
    // Remove abandoned setups before starting a new one.
    for (const f of factors.data?.all ?? [])
      if (f.factor_type === "totp" && f.status === "unverified")
        await supabase.auth.mfa.unenroll({ factorId: f.id });
    const enroll = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `CONECTA IA Admin ${new Date().toISOString().slice(0, 10)}`,
    });
    if (enroll.error)
      return setStep({
        kind: "error",
        message:
          "A autenticação em duas etapas não pôde ser iniciada. Tente novamente em instantes.",
      });
    setStep({
      kind: "enroll",
      factorId: enroll.data.id,
      qr: enroll.data.totp.qr_code,
      secret: enroll.data.totp.secret,
    });
  }

  useEffect(() => {
    void check();
  }, []);

  async function confirm() {
    if (step.kind !== "verify" && step.kind !== "enroll") return;
    if (!/^\d{6}$/.test(code)) return setError("Digite os 6 números do aplicativo autenticador.");
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.mfa.challengeAndVerify({
      factorId: step.factorId,
      code,
    });
    setBusy(false);
    if (e) return setError("Código inválido ou expirado. Confira o aplicativo e tente de novo.");
    setCode("");
    await check();
  }

  if (step.kind === "ready")
    return (
      <>
        {children}
        {canEnroll && (
          <Button
            variant="outline"
            size="sm"
            className="fixed bottom-4 right-4 z-50"
            onClick={() => void startEnroll()}
          >
            <ShieldCheck /> Ativar verificação em duas etapas (opcional)
          </Button>
        )}
      </>
    );
  const optional = step.kind === "enroll";
  return (
    <div className="admin-gate dark">
      <div className="admin-gate-card">
        <BrandMark size={56} />
        {step.kind === "checking" ? (
          <p className="flex items-center gap-2">
            <LoaderCircle className="animate-spin" size={16} /> Verificando segurança…
          </p>
        ) : step.kind === "error" ? (
          <>
            <h1>Verificação indisponível</h1>
            <p>{step.message}</p>
            <Button onClick={() => void check()}>Tentar novamente</Button>
          </>
        ) : (
          <>
            <ShieldCheck className="admin-gate-icon" />
            <h1>
              {step.kind === "enroll"
                ? "Ative a verificação em duas etapas"
                : "Confirme sua identidade"}
            </h1>
            {step.kind === "enroll" ? (
              <>
                <p>
                  Opcional: mais segurança para sua conta. Abra um aplicativo autenticador
                  (Google Authenticator, Microsoft Authenticator ou 1Password) e leia o código
                  abaixo.
                </p>
                <img
                  src={step.qr}
                  alt="Código QR para o aplicativo autenticador"
                  className="admin-qr"
                />
                <p className="admin-secret">
                  Sem câmera? Digite a chave: <code>{step.secret}</code>
                </p>
              </>
            ) : (
              <p>Digite o código de 6 números do seu aplicativo autenticador.</p>
            )}
            <form
              className="admin-code-form"
              onSubmit={(e) => {
                e.preventDefault();
                void confirm();
              }}
            >
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                aria-label="Código do autenticador"
                placeholder="000000"
              />
              <Button type="submit" disabled={busy}>
                {busy ? "Confirmando…" : "Confirmar"}
              </Button>
            </form>
            {error && <p className="admin-error">{error}</p>}
            {optional && (
              <Button variant="ghost" onClick={() => setStep({ kind: "ready" })}>
                Agora não
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
