export type ServiceIntent = "provide" | "hire";

// This is an onboarding preference, never an authorization role.
export function serviceIntent(value: unknown): ServiceIntent | null {
  return value === "provide" || value === "hire" ? value : null;
}

export const pendingIntentKey = "conecta:pending-service-intent";
