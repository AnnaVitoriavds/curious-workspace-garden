import { useQuery } from "@tanstack/react-query";
import { Paperclip, CalendarDays, Gauge, Layers } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "./session";
import { attachmentSchema, detailLabels, projectWorkModes, urgencyLevels } from "@/lib/conecta/project-brief";
import { z } from "zod";

const date = (v: string) => (v ? new Date(`${v}T12:00:00`).toLocaleDateString("pt-BR") : "");

/** Structured brief of a published project, with protected attachments for signed-in people. */
export function ProjectDetails({ details }: { details: unknown }) {
  const { user } = useSession();
  const d = (details && typeof details === "object" ? details : {}) as Record<string, unknown>;
  const str = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");
  const files = z.array(attachmentSchema).catch([]).parse(d["attachments"]);
  const links = useQuery({
    queryKey: ["project-files", files.map((f) => f.path).join("|")],
    enabled: !!user && files.length > 0,
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.storage.from("project-files").createSignedUrls(files.map((f) => f.path), 3600);
      return Object.fromEntries((data ?? []).map((r) => [r.path ?? "", r.signedUrl]));
    },
  });
  const sections = detailLabels.filter((l) => str(l.key));
  const facts = [
    str("work_mode") && { icon: Layers, text: projectWorkModes.find((w) => w.key === str("work_mode"))?.label },
    str("urgency") && { icon: Gauge, text: `Urgência: ${urgencyLevels.find((u) => u.key === str("urgency"))?.label ?? ""}` },
    (str("start_date") || str("deadline_date")) && {
      icon: CalendarDays,
      text: [str("start_date") && `Início ${date(str("start_date"))}`, str("deadline_date") && `Conclusão ${date(str("deadline_date"))}`].filter(Boolean).join(" · "),
    },
    str("staged_delivery") === "sim" && { icon: Layers, text: "Aceita entregas por etapas" },
  ].filter(Boolean) as { icon: typeof Layers; text: string }[];
  if (!sections.length && !facts.length && !files.length) return null;
  return (
    <div className="project-details">
      {facts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {facts.map((f) => (
            <span key={f.text} className="muted-chip inline-flex items-center gap-1">
              <f.icon size={13} /> {f.text}
            </span>
          ))}
        </div>
      )}
      {sections.map((l) => (
        <div key={l.key}>
          <h4>{l.label}</h4>
          <p className="whitespace-pre-wrap">{str(l.key)}</p>
        </div>
      ))}
      {files.length > 0 && (
        <div>
          <h4>Arquivos e referências</h4>
          {!user ? (
            <p className="text-xs text-muted-foreground">Entre para ver os {files.length} anexos.</p>
          ) : (
            <ul className="attachment-list">
              {files.map((f) => (
                <li key={f.path}>
                  <Paperclip size={15} />
                  {links.data?.[f.path] ? (
                    <a className="min-w-0 truncate underline" href={links.data[f.path] ?? undefined} target="_blank" rel="noreferrer">
                      {f.name}
                    </a>
                  ) : (
                    <span className="min-w-0 truncate">{f.name}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
