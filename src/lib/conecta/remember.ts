import { supabase } from "@/integrations/supabase/client";

const flag = "conecta:session-only";
const tab = "conecta:session-alive";

/** Called right after a successful login. Without "lembrar de mim", the session ends when the browser closes. */
export function setRememberChoice(remember: boolean) {
  try {
    if (remember) localStorage.removeItem(flag);
    else localStorage.setItem(flag, "1");
    sessionStorage.setItem(tab, "1");
  } catch {
    // Storage unavailable: the session simply stays as the browser keeps it.
  }
}

export async function enforceRememberChoice() {
  try {
    if (localStorage.getItem(flag) === "1" && sessionStorage.getItem(tab) !== "1") {
      localStorage.removeItem(flag);
      await supabase.auth.signOut({ scope: "local" });
    }
    sessionStorage.setItem(tab, "1");
  } catch {
    // Ignore storage errors.
  }
}
