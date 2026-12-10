import { z } from "zod";
export const pricingSchema = z
  .object({
    hours: z.number().min(0.5).max(10000),
    rate: z.number().min(0).max(100000),
    costs: z.number().min(0).max(10000000),
    margin: z.number().min(0).max(80),
    tax: z.number().min(0).max(40),
    commission: z.number().min(0).max(40),
    discount: z.number().min(0).max(80),
    installments: z.number().int().min(1).max(24),
  })
  .refine((v) => v.margin + v.tax + v.commission < 100, {
    message: "Margem, impostos e comissão devem somar menos de 100%.",
  });
export type PricingInput = z.infer<typeof pricingSchema>;
export const initialPricing: PricingInput = {
  hours: 40,
  rate: 80,
  costs: 200,
  margin: 20,
  tax: 6,
  commission: 0,
  discount: 0,
  installments: 1,
};
const round = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
export function calculatePrice(input: PricingInput) {
  const v = pricingSchema.parse(input);
  const cost = v.hours * v.rate + v.costs;
  const minimum = cost / (1 - (v.tax + v.commission) / 100);
  const price = cost / (1 - (v.margin + v.tax + v.commission) / 100);
  const total = price * (1 - v.discount / 100);
  const deductions = (total * (v.tax + v.commission)) / 100;
  const profit = total - deductions - cost;
  return {
    cost: round(cost),
    minimum: round(minimum),
    price: round(price),
    total: round(total),
    profit: round(profit),
    deductions: round(deductions),
    installment: round(total / v.installments),
    actualMargin: total ? round((profit / total) * 100) : 0,
    markup: cost ? round((total / cost - 1) * 100) : 0,
    belowMinimum: total < minimum,
  };
}
export const money = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

export type FeeBracket = { upTo: number | null; rate: number };
/** Owner-confirmed starting brackets; the admin console can change them in the database. */
export const defaultFeeBrackets: FeeBracket[] = [
  { upTo: 500, rate: 5 },
  { upTo: 2000, rate: 10 },
  { upTo: 10000, rate: 20 },
  { upTo: null, rate: 30 },
];
export function hirerFeeRate(projectValue: number, brackets: FeeBracket[] = defaultFeeBrackets) {
  const hit = brackets.find((b) => b.upTo === null || projectValue <= b.upTo);
  return hit?.rate ?? brackets[brackets.length - 1]?.rate ?? 30;
}
export function hirerFee(projectValue: number, brackets: FeeBracket[] = defaultFeeBrackets) {
  const rate = hirerFeeRate(projectValue, brackets);
  const fee = round((projectValue * rate) / 100);
  return { rate, fee, hirerTotal: round(projectValue + fee) };
}
const pct = (v: number) => `${String(v).replace(".", ",")}%`;
/** Plain-language description of the brackets, e.g. "5% até R$ 500,00 e 30% acima". */
export function describeFeeBrackets(brackets: FeeBracket[] = defaultFeeBrackets) {
  const parts = brackets.map((b) => (b.upTo === null ? `${pct(b.rate)} acima` : `${pct(b.rate)} até ${money(b.upTo)}`));
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}
/** Checks a bracket list the same way the database does before saving. */
export function feeBracketErrors(brackets: FeeBracket[]): string[] {
  const errors: string[] = [];
  if (brackets.length < 1 || brackets.length > 10) errors.push("Use de 1 a 10 faixas.");
  let prev = 0;
  brackets.forEach((b, i) => {
    if (!Number.isFinite(b.rate) || b.rate < 0 || b.rate > 30) errors.push(`Faixa ${i + 1}: a taxa deve ficar entre 0% e 30%.`);
    const last = i === brackets.length - 1;
    if (last && b.upTo !== null) errors.push("A última faixa vale para qualquer valor acima e não tem limite.");
    if (!last) {
      if (b.upTo === null || !Number.isFinite(b.upTo) || b.upTo <= prev) errors.push(`Faixa ${i + 1}: os limites devem ser crescentes.`);
      else prev = b.upTo;
    }
  });
  return errors;
}

/** Hiring fee for job vacancies: share of the first monthly salary, by salary bracket (owner rule). */
export function jobFeeRate(salary: number) {
  return salary <= 2000 ? 20 : salary <= 5000 ? 30 : 40;
}
