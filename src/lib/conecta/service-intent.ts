export type ServiceIntent = "provide" | "hire" | "job";

// This is an onboarding preference, never an authorization role.
export function serviceIntent(value: unknown): ServiceIntent | null {
  return value === "provide" || value === "hire" || value === "job" ? value : null;
}

export const pendingIntentKey = "conecta:pending-service-intent";

type Destination =
  | { to: "/" }
  | { to: "/perfil" }
  | { to: "/propostas" }
  | { to: "/oportunidades"; search: { categoria: "empregos" } };

/** Where a person lands after signing in, by their chosen objective. */
export function loginDestination(intent: ServiceIntent | null): Destination {
  if (intent === "hire") return { to: "/propostas" };
  if (intent === "job") return { to: "/oportunidades", search: { categoria: "empregos" } };
  return { to: "/" };
}

/** Where a new account goes right after confirming the e-mail. */
export function signupDestination(intent: ServiceIntent | null): Destination {
  if (intent === "provide") return { to: "/perfil" };
  return loginDestination(intent);
}
