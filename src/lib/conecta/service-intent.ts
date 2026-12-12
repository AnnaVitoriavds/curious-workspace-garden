export type ServiceIntent = "provide" | "hire" | "job" | "company";

export function serviceIntent(value: unknown): ServiceIntent | null {
  return value === "provide" || value === "hire" || value === "job" || value === "company" ? value : null;
}

export function allIntents(value: unknown): ServiceIntent[] {
  if (Array.isArray(value)) {
    return value.filter((v): v is ServiceIntent => v === "provide" || v === "hire" || v === "job" || v === "company");
  }
  const single = serviceIntent(value);
  return single ? [single] : ["provide"];
}

export const pendingIntentKey = "conecta:pending-service-intent";

type Destination =
  | { to: "/" }
  | { to: "/perfil" }
  | { to: "/propostas" }
  | { to: "/oportunidades"; search: { categoria: "empregos" } };

export function loginDestination(intent: ServiceIntent | null): Destination {
  if (intent === "hire" || intent === "company") return { to: "/propostas" };
  if (intent === "job") return { to: "/oportunidades", search: { categoria: "empregos" } };
  return { to: "/" };
}

export function signupDestination(intent: ServiceIntent | null): Destination {
  if (intent === "provide") return { to: "/perfil" };
  return loginDestination(intent);
}
