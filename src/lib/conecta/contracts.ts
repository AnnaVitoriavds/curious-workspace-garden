// Browser-safe contract helpers. The database functions create, accept and cancel contracts.
export type ContractStatus = "pending" | "active" | "cancelled";
export const contractStatusLabel: Record<ContractStatus, string> = {
  pending: "Aguardando aceite",
  active: "Ativo",
  cancelled: "Cancelado",
};

type Signatures = {
  status: string;
  hirer_id: string;
  provider_id: string;
  hirer_accepted_at: string | null;
  provider_accepted_at: string | null;
};

/** Whether this person still needs to confirm the contract. */
export function needsMyAcceptance(c: Signatures, me: string): boolean {
  if (c.status !== "pending") return false;
  if (me === c.hirer_id) return !c.hirer_accepted_at;
  if (me === c.provider_id) return !c.provider_accepted_at;
  return false;
}
