import { useAvatarUrl } from "@/components/conecta/person-avatar";

/** Profile cover image from the private avatars bucket (signed URL), with a branded gradient fallback. */
export function ProfileCover({ path, children }: { path: string | null | undefined; children?: React.ReactNode }) {
  const url = useAvatarUrl(path);
  return (
    <div
      className="relative h-40 w-full overflow-hidden rounded-2xl bg-linear-to-br from-primary/70 via-primary/30 to-[var(--gold)]/40 sm:h-56"
      data-testid="profile-cover"
    >
      {url && <img src={url} alt="Capa do perfil" className="h-full w-full object-cover" />}
      {children && <div className="absolute right-3 bottom-3 flex gap-2">{children}</div>}
    </div>
  );
}

export function GalleryImage({ path, alt }: { path: string | null | undefined; alt: string }) {
  const url = useAvatarUrl(path);
  if (!path) return null;
  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl bg-muted">
      {url && <img src={url} alt={alt} loading="lazy" className="h-full w-full object-cover" />}
    </div>
  );
}
