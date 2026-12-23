import { randomUUID } from "node:crypto";
import { scan } from "./checks";
import { judge } from "./gate";
import type { Report, Writer } from "./types";
import { badDrafts, claudeDrafts, templateDrafts } from "./writers";

const TOP = 3;

export async function buildReport(url: string, html: string, writer: Writer): Promise<Report> {
  const findings = scan(html);
  const top = findings.slice(0, TOP);
  const drafts =
    !top.length ? []
    : writer === "claude" ? await claudeDrafts(top)
    : writer === "bad-drafts" ? badDrafts(top)
    : templateDrafts(top);
  // Code sets the order, not the model.
  const rank = (id: string) => {
    const i = top.findIndex((f) => f.id === id);
    return i === -1 ? TOP : i;
  };
  const verdicts = drafts.map((d) => judge(d, top)).sort((a, b) => rank(a.draft.findingId) - rank(b.draft.findingId));
  return { id: randomUUID(), url, writer, createdAt: new Date().toISOString(), findings, verdicts };
}
