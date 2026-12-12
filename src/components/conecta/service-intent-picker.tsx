import { BriefcaseBusiness, Handshake, GraduationCap, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ServiceIntent } from "@/lib/conecta/service-intent";

export function ServiceIntentPicker({
  value,
  onChange,
  multiple = false,
  disabled = false,
}: {
  value: ServiceIntent | ServiceIntent[] | null;
  onChange: (value: ServiceIntent[]) => void;
  multiple?: boolean;
  disabled?: boolean;
}) {
  const currentArray = Array.isArray(value) ? value : value ? [value] : [];

  const options = [
    { key: "provide" as const, title: "Quero oferecer meus serviços", text: "Ofereça seus serviços e conquiste clientes", icon: BriefcaseBusiness, tone: "lavender" },
    { key: "hire" as const, title: "Quero contratar profissionais", text: "Encontre profissionais e publique projetos", icon: Handshake, tone: "mint" },
    { key: "job" as const, title: "Estou procurando emprego", text: "Encontre vagas com inteligência artificial", icon: GraduationCap, tone: "blue" },
    { key: "company" as const, title: "Represento uma empresa", text: "Segmento e necessidades corporativas", icon: Building2, tone: "gold" },
  ];

  function toggle(key: ServiceIntent) {
    if (multiple) {
      if (currentArray.includes(key)) {
        if (currentArray.length > 1) {
          onChange(currentArray.filter((k) => k !== key));
        }
      } else {
        onChange([...currentArray, key]);
      }
    } else {
      onChange([key]);
    }
  }

  return (
    <fieldset className="min-w-0 space-y-3" disabled={disabled}>
      <legend className="mb-3 text-sm font-semibold">O que você busca na CONECTA IA?</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((o) => {
          const selected = currentArray.includes(o.key);
          return (
            <button
              type="button"
              key={o.key}
              className={`auth-choice text-left transition-all duration-300 transform hover:scale-[1.02] ${selected ? "border-primary ring-2 ring-primary/20 bg-primary/5" : ""}`}
              onClick={() => toggle(o.key)}
              disabled={disabled}
            >
              <span className={`tool-icon ${o.tone}`}>
                <o.icon />
              </span>
              <span className="min-w-0">
                <strong>{o.title}</strong>
                <span>{o.text}</span>
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
