import { regionCities, remoteLabel } from "@/lib/conecta/regions";

export function RegionSelect({
  value,
  onChange,
  allowRemote = true,
  emptyLabel,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  allowRemote?: boolean;
  emptyLabel?: string;
  ariaLabel?: string;
}) {
  return (
    <select className="field" aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)}>
      {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
      {allowRemote && <option value={remoteLabel}>{remoteLabel}</option>}
      <optgroup label="Distrito Federal">
        {regionCities.filter((c) => c.uf === "DF").map((c) => (
          <option key={c.name} value={`${c.name} - DF`}>{c.name} - DF</option>
        ))}
      </optgroup>
      <optgroup label="Entorno (Goiás)">
        {regionCities.filter((c) => c.uf === "GO").map((c) => (
          <option key={c.name} value={`${c.name} - GO`}>{c.name} - GO</option>
        ))}
      </optgroup>
    </select>
  );
}
