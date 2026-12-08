import { Link } from "@tanstack/react-router";
import { HeartHandshake, MessageCircle, ArrowRight, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PersonAvatar } from "./person-avatar";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export function MatchCelebration({
  match,
  onClose,
}: {
  match: {
    id: string;
    name: string;
    ownName: string;
    mode: string;
    avatarPath?: string | null;
    ownAvatarPath?: string | null;
  } | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!match}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="match-celebration">
        <svg className="cx-connect" viewBox="0 0 160 80" aria-hidden>
          <line x1="40" y1="40" x2="120" y2="40" className="cx-connect-line" />
          <rect x="22" y="22" width="36" height="36" rx="10" className="cx-connect-a" />
          <circle cx="120" cy="40" r="18" className="cx-connect-b" />
          <circle cx="80" cy="40" r="5" className="cx-connect-dot" />
        </svg>
        <span className="eyebrow justify-center">CONEXÃO REALIZADA</span>
        <DialogTitle>Vocês fizeram uma conexão!</DialogTitle>
        <DialogDescription>
          Comece uma conversa e transforme essa oportunidade em realidade.
        </DialogDescription>
        <div className="match-duo">
          <div>
            <PersonAvatar
              className="match-duo-avatar"
              name={match?.ownName}
              path={match?.ownAvatarPath}
              fallback={<UserRound />}
            />
            <strong>{match?.ownName || "Você"}</strong>
          </div>
          <HeartHandshake className="text-primary" />
          <div>
            <PersonAvatar
              className="match-duo-avatar"
              name={match?.name}
              path={match?.avatarPath}
              fallback={<UserRound />}
            />
            <strong>{match?.name || "Sua conexão"}</strong>
          </div>
        </div>
        {match && (
          <Button asChild className="w-full">
            <Link to="/conversas" search={{ match: match.id }} onClick={onClose}>
              <MessageCircle />
              Iniciar conversa
            </Link>
          </Button>
        )}
        <Button variant="outline" className="w-full" onClick={onClose}>
          Continuar explorando <ArrowRight />
        </Button>
        <p className="form-note">
          Um match abre uma conversa. Não cria contrato nem contratação automática.
        </p>
      </DialogContent>
    </Dialog>
  );
}
