/** Renders terms text: "## " lines are headings, "- " lines are bullet points. */
export function TermsBody({ body }: { body: string }) {
  const blocks: { kind: "h" | "p" | "ul"; lines: string[] }[] = [];
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("## ")) blocks.push({ kind: "h", lines: [line.slice(3)] });
    else if (line.startsWith("- ")) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.lines.push(line.slice(2));
      else blocks.push({ kind: "ul", lines: [line.slice(2)] });
    } else blocks.push({ kind: "p", lines: [line] });
  }
  return (
    <div className="terms-body">
      {blocks.map((b, i) =>
        b.kind === "h" ? (
          <h3 key={i}>{b.lines[0]}</h3>
        ) : b.kind === "ul" ? (
          <ul key={i}>
            {b.lines.map((l, j) => (
              <li key={j}>{l}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{b.lines[0]}</p>
        ),
      )}
    </div>
  );
}

export const audienceLabel: Record<string, string> = {
  provide: "Prestadores de serviços e freelancers",
  hire: "Clientes e empresas contratantes",
  job: "Quem busca emprego",
};

export const dateTime = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
