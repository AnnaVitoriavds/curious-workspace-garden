import { Link } from "@tanstack/react-router";
import { HeartHandshake, MessageCircle, ArrowRight, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export function MatchCelebration({
  match,
  onClose,
}: {
  match: { id: string; name: string; ownName: string; mode: string } | null;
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
        <div className="match-celebration-mark">
          <HeartHandshake size={34} />
        </div>
        <span className="eyebrow justify-center">DUAS PESSOAS. UMA NOVA POSSIBILIDADE.</span>
        <DialogTitle>
          DEU MATCH
          <br />
          PROFISSIONAL!
        </DialogTitle>
        <DialogDescription>Grandes oportunidades começam com boas conexões.</DialogDescription>
        <div className="match-duo">
          <div>
            <span className="match-duo-avatar">{match?.ownName.slice(0, 1) || <UserRound />}</span>
            <strong>{match?.ownName || "Você"}</strong>
          </div>
          <HeartHandshake className="text-primary" />
          <div>
            <span className="match-duo-avatar">{match?.name.slice(0, 1) || <UserRound />}</span>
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
