// Pure helpers for profile photos; kept browser-safe so they can be tested.
export const avatarBucket = "avatars";
export const avatarMaxBytes = 3 * 1024 * 1024;
export const avatarTypes = ["image/jpeg", "image/png", "image/webp"] as const;

export function avatarError(file: { type: string; size: number }): string | null {
  if (!(avatarTypes as readonly string[]).includes(file.type))
    return "Use uma foto em JPG, PNG ou WebP.";
  if (file.size > avatarMaxBytes) return "A foto deve ter no máximo 3 MB.";
  if (file.size === 0) return "O arquivo está vazio.";
  return null;
}

export function avatarPathFor(userId: string, type: string, stamp: number): string {
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  return `${userId}/avatar-${stamp}.${ext}`;
}

export function intentLabel(value: string | null | undefined): string | null {
  if (value === "provide") return "Prestador de serviço";
  if (value === "hire") return "Contratante";
  if (value === "job") return "Busca emprego";
  return null;
}
