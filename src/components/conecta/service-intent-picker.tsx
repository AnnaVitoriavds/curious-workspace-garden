import { BriefcaseBusiness, Handshake, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ServiceIntent } from "@/lib/conecta/service-intent";

export function ServiceIntentPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: ServiceIntent | null;
  onChange: (value: ServiceIntent) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="min-w-0 space-y-3" disabled={disabled}>
      <legend className="mb-3 text-sm font-semibold">O que você busca na CONECTA IA?</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button
          type="button"
          variant={value === "provide" ? "default" : "outline"}
          className="h-auto min-h-16 whitespace-normal px-3"
          aria-pressed={value === "provide"}
          disabled={disabled}
          onClick={() => onChange("provide")}
        >
          <BriefcaseBusiness /> Sou prestador de serviço
        </Button>
        <Button
          type="button"
          variant={value === "hire" ? "default" : "outline"}
          className="h-auto min-h-16 whitespace-normal px-3"
          aria-pressed={value === "hire"}
          disabled={disabled}
          onClick={() => onChange("hire")}
        >
          <Handshake /> Quero contratar
        </Button>
        <Button
          type="button"
          variant={value === "job" ? "default" : "outline"}
          className="h-auto min-h-16 whitespace-normal px-3"
          aria-pressed={value === "job"}
          disabled={disabled}
          onClick={() => onChange("job")}
        >
          <GraduationCap /> Estou buscando emprego
        </Button>
      </div>
    </fieldset>
  );
}
