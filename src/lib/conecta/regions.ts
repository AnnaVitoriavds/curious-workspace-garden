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

/** Approximate centre of each city (lat, lng), used only to sort by distance in the browser. */
export const cityCoords: Record<string, [number, number]> = {
  "Plano Piloto": [-15.7939, -47.8828], "Águas Claras": [-15.8344, -48.0262], "Brazlândia": [-15.675, -48.201],
  "Candangolândia": [-15.85, -47.95], "Ceilândia": [-15.819, -48.108], "Cruzeiro": [-15.79, -47.94],
  "Gama": [-16.019, -48.061], "Guará": [-15.823, -47.979], "Itapoã": [-15.749, -47.77],
  "Jardim Botânico": [-15.87, -47.79], "Lago Norte": [-15.737, -47.859], "Lago Sul": [-15.84, -47.87],
  "Núcleo Bandeirante": [-15.871, -47.967], "Paranoá": [-15.774, -47.779], "Park Way": [-15.9, -47.96],
  "Planaltina": [-15.62, -47.652], "Recanto das Emas": [-15.915, -48.064], "Riacho Fundo": [-15.883, -48.017],
  "Samambaia": [-15.878, -48.084], "Santa Maria": [-16.018, -48.005], "São Sebastião": [-15.903, -47.772],
  "SCIA/Estrutural": [-15.783, -47.99], "Sobradinho": [-15.653, -47.79], "Sudoeste/Octogonal": [-15.798, -47.926],
  "Taguatinga": [-15.833, -48.056], "Vicente Pires": [-15.806, -48.03], "Valparaíso de Goiás": [-16.065, -47.975],
  "Cidade Ocidental": [-16.076, -47.925], "Luziânia": [-16.253, -47.95], "Novo Gama": [-16.059, -48.042],
  "Águas Lindas de Goiás": [-15.762, -48.281], "Santo Antônio do Descoberto": [-15.941, -48.257],
  "Formosa": [-15.537, -47.334], "Planaltina de Goiás": [-15.452, -47.614], "Cristalina": [-16.768, -47.613],
  "Padre Bernardo": [-15.16, -48.283],
};

export function distanceKm(a: [number, number], b: [number, number]) {
  const r = (x: number) => (x * Math.PI) / 180;
  const dLat = r(b[0] - a[0]);
  const dLng = r(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Distance from a point to a stored location's city; null for remote or unknown cities. */
export function distanceToLocation(point: [number, number], location: string | null | undefined) {
  const c = cityOf(location);
  const hit = regionCities.find((x) => cityOf(x.name) === c);
  const coords = hit ? cityCoords[hit.name] : undefined;
  return coords ? distanceKm(point, coords) : null;
}

/** Nearest region city to a point. */
export function nearestCity(point: [number, number]) {
  let best: { name: string; uf: string; km: number } | null = null;
  for (const c of regionCities) {
    const coords = cityCoords[c.name];
    if (!coords) continue;
    const km = distanceKm(point, coords);
    if (!best || km < best.km) best = { name: c.name, uf: c.uf, km };
  }
  return best;
}

