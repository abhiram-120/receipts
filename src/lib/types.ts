/** One thing found on the page. `snippet` is copied from the HTML and never edited. */
export type Evidence = { id: string; snippet: string; facts: Record<string, string | number> };

export type Finding = {
  id: string;
  check: string;
  summary: string;
  /** How much this kind of problem matters, 1 to 5. Set by hand per check. */
  weight: number;
  /** How many times it happens on the page. */
  count: number;
  evidence: Evidence[];
};

export type TicketDraft = {
  findingId: string;
  title: string;
  problem: string;
  fix: string;
  acceptance: string[];
  proof: { evidenceId: string; quote: string }[];
};

export type Rejection = { rule: string; reason: string };
export type Verdict = { draft: TicketDraft; accepted: boolean; rejections: Rejection[] };
export type Writer = "claude" | "template" | "bad-drafts";

export type Report = {
  id: string;
  url: string;
  writer: Writer;
  createdAt: string;
  findings: Finding[];
  verdicts: Verdict[];
};
