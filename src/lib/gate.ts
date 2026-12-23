import type { Finding, Rejection, TicketDraft, Verdict } from "./types";

/**
 * No proof, no ticket.
 *
 * The model writes the words. This file decides whether anyone sees them. It never calls a
 * model, so the same draft always gets the same answer.
 */

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

const WORD_NUMBERS: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  half: "50%", double: "2x", twice: "2x", dozen: "12", hundred: "100", thousand: "1000",
};

/** "one" is usually just a word ("the first one"), so it is left out of the prose check. */
function numbersIn(text: string): string[] {
  const digits = text.match(/\d+(?:[.,]\d+)*/g) ?? [];
  const words = (text.toLowerCase().match(/\b[a-z]+\b/g) ?? []).filter((w) => w !== "one" && w in WORD_NUMBERS);
  return [...digits.map((d) => d.replace(/,/g, "")), ...words.map((w) => WORD_NUMBERS[w]!)];
}

/** The scanner reads HTML. It has no analytics, so it cannot know any of these. */
const OUTCOMES =
  /\b(revenue|sales|conversions?|convert(?:s|ing|ed)?|bounce|abandon\w*|drop[- ]?off|losing|lost|profit|aov|roi|rank(?:s|ing|ings)?|traffic|complain\w*)\b/i;

const LINKS = /\bhttps?:\/\/[^\s"')]+|\bwww\.[^\s"')]+|\b[\w.+-]+@[\w-]+\.\w+/gi;

type Rule = (draft: TicketDraft, finding: Finding) => string | null;

const allText = (d: TicketDraft) => [d.title, d.problem, d.fix, ...d.acceptance].join("\n");

const RULES: Record<string, Rule> = {
  "has-proof": (d) => (d.proof.length ? null : "The ticket quotes nothing from the page."),

  "real-evidence": (d, f) => {
    const bad = d.proof.find((p) => !f.evidence.some((e) => e.id === p.evidenceId));
    return bad ? `It points at "${bad.evidenceId}", which this finding doesn't have.` : null;
  },

  "exact-quote": (d, f) => {
    const bad = d.proof.find((p) => {
      const e = f.evidence.find((x) => x.id === p.evidenceId);
      return e && (clean(p.quote).length < 6 || !clean(e.snippet).includes(clean(p.quote)));
    });
    return bad ? `The quote "${bad.quote.slice(0, 80)}" isn't on the page.` : null;
  },

  "known-numbers": (d, f) => {
    const cited = f.evidence.filter((e) => d.proof.some((p) => p.evidenceId === e.id));
    const known = new Set(cited.flatMap((e) => [...numbersIn(e.snippet), ...Object.values(e.facts).map(String)]));
    // Targets like "under 200 KB" belong in the fix, so only the claims are checked here.
    const bad = numbersIn(`${d.title}\n${d.problem}`).find((n) => !known.has(n));
    return bad ? `The number ${bad} doesn't come from the page.` : null;
  },

  "no-outcomes": (d) => {
    const hit = allText(d).match(OUTCOMES);
    return hit ? `It talks about "${hit[0]}". The scanner has no analytics, so nobody can know that.` : null;
  },

  "no-new-links": (d, f) => {
    const page = f.evidence.map((e) => e.snippet).join("\n");
    const bad = (allText(d).match(LINKS) ?? []).find((l) => !page.includes(l));
    return bad ? `It links to ${bad}, which isn't in the evidence.` : null;
  },
};

export function judge(draft: TicketDraft, findings: Finding[]): Verdict {
  const finding = findings.find((f) => f.id === draft.findingId);
  if (!finding) {
    return {
      draft,
      accepted: false,
      rejections: [{ rule: "real-finding", reason: `The scan never found "${draft.findingId}".` }],
    };
  }
  const rejections: Rejection[] = Object.entries(RULES).flatMap(([rule, check]) => {
    const reason = check(draft, finding);
    return reason ? [{ rule, reason }] : [];
  });
  return { draft, accepted: rejections.length === 0, rejections };
}
