/** CONECTA IA is regional: Distrito Federal and its surroundings (Entorno, GO). */
export const regionCities = [
  { name: "Plano Piloto", uf: "DF" },
  { name: "Águas Claras", uf: "DF" },
  { name: "Brazlândia", uf: "DF" },
  { name: "Candangolândia", uf: "DF" },
  { name: "Ceilândia", uf: "DF" },
  { name: "Cruzeiro", uf: "DF" },
  { name: "Gama", uf: "DF" },
  { name: "Guará", uf: "DF" },
  { name: "Itapoã", uf: "DF" },
  { name: "Jardim Botânico", uf: "DF" },
  { name: "Lago Norte", uf: "DF" },
  { name: "Lago Sul", uf: "DF" },
  { name: "Núcleo Bandeirante", uf: "DF" },
  { name: "Paranoá", uf: "DF" },
  { name: "Park Way", uf: "DF" },
  { name: "Planaltina", uf: "DF" },
  { name: "Recanto das Emas", uf: "DF" },
  { name: "Riacho Fundo", uf: "DF" },
  { name: "Samambaia", uf: "DF" },
  { name: "Santa Maria", uf: "DF" },
  { name: "São Sebastião", uf: "DF" },
  { name: "SCIA/Estrutural", uf: "DF" },
  { name: "Sobradinho", uf: "DF" },
  { name: "Sudoeste/Octogonal", uf: "DF" },
  { name: "Taguatinga", uf: "DF" },
  { name: "Vicente Pires", uf: "DF" },
  { name: "Valparaíso de Goiás", uf: "GO" },
  { name: "Cidade Ocidental", uf: "GO" },
  { name: "Luziânia", uf: "GO" },
  { name: "Novo Gama", uf: "GO" },
  { name: "Águas Lindas de Goiás", uf: "GO" },
  { name: "Santo Antônio do Descoberto", uf: "GO" },
  { name: "Formosa", uf: "GO" },
  { name: "Planaltina de Goiás", uf: "GO" },
  { name: "Cristalina", uf: "GO" },
  { name: "Padre Bernardo", uf: "GO" },
] as const;

export const remoteLabel = "Remoto";
export const regionLabels = regionCities.map((c) => `${c.name} - ${c.uf}`);

const norm = (v: string) =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** City part of a stored location ("Gama - DF" → "gama"). */
export const cityOf = (location: string | null | undefined) =>
  norm((location ?? "").split(/\s+-\s+|,/)[0] ?? "");

/** Whether a location matches the chosen city filter. Empty filter matches all; remote always matches. */
export function inCity(location: string | null | undefined, city: string) {
  if (!city) return true;
  const c = cityOf(location);
  return c === norm(remoteLabel) || c === cityOf(city);
}
