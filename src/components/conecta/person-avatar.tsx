import { useQuery } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { avatarBucket } from "@/lib/conecta/avatar";

export function useAvatarUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["avatar-url", path],
    enabled: !!path,
    staleTime: 45 * 60 * 1000,
    queryFn: async () => {
      if (!path) return null;
      const { data, error } = await supabase.storage
        .from(avatarBucket)
        .createSignedUrl(path, 60 * 60);
      if (error) return null;
      return data.signedUrl;
    },
  }).data;
}

export function PersonAvatar({
  name,
  path,
  className = "avatar",
  fallback,
}: {
  name: string | null | undefined;
  path: string | null | undefined;
  className?: string;
  fallback?: ReactNode;
}) {
  const url = useAvatarUrl(path);
  const initial = name?.trim().slice(0, 1);
  return (
    <span className={`${className} overflow-hidden`}>
      {url ? (
        <img
          src={url}
          alt={name ? `Foto de ${name}` : "Foto de perfil"}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        initial || fallback || <UserRound size={18} />
      )}
    </span>
  );
}
