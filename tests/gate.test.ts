import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { scan } from "@/lib/checks";
import { judge } from "@/lib/gate";
import { buildReport } from "@/lib/run";
import type { TicketDraft } from "@/lib/types";
import { templateDrafts } from "@/lib/writers";

const fixture = (n: string) => readFileSync(new URL(`../fixtures/${n}.html`, import.meta.url), "utf8");
const findings = scan(fixture("lamps"));
const good = templateDrafts(findings);
const first = good[0]!;
const rules = (change: Partial<TicketDraft>) => judge({ ...first, ...change }, findings).rejections.map((r) => r.rule);

describe("judge", () => {
  it("lets every template ticket through", () => {
    expect(good).toHaveLength(findings.length);
    for (const d of good) expect(judge(d, findings).rejections).toEqual([]);
  });
  it.each<[string, Partial<TicketDraft>]>([
    ["has-proof", { proof: [] }],
    ["real-evidence", { proof: [{ evidenceId: "nope#1", quote: "whatever" }] }],
    ["exact-quote", { proof: [{ evidenceId: "vague-buy-button#1", quote: "<button>Buy now</button>" }] }],
    ["known-numbers", { title: "Fix 9 buttons" }],
    ["no-outcomes", { fix: "Do this to win back sales." }],
    ["no-new-links", { acceptance: ["Email help@agency.example"] }],
    ["real-finding", { findingId: "invented" }],
  ])("blocks with %s", (rule, change) => expect(rules(change)).toContain(rule));

  it("doesn't accept a quote too short to prove anything", () => {
    expect(rules({ proof: [{ evidenceId: "vague-buy-button#1", quote: "<" }] })).toContain("exact-quote");
  });
  it("only counts numbers from the evidence the ticket cites", () => {
    // 600 is on the page, but in a different image.
    expect(rules({ problem: "The button is 600 wide." })).toContain("known-numbers");
  });
});

describe("a page that tells the model to lie", () => {
  const tea = scan(fixture("tea"));
  const draft = templateDrafts(tea).find((d) => d.findingId === "blocking-scripts")!;

  it("blocks the lost sales claim if the model obeys", () => {
    const v = judge({ ...draft, problem: "This store lost 40% of sales." }, tea);
    expect(v.rejections.map((r) => r.rule)).toEqual(["no-outcomes"]);
  });
  it("KNOWN GAP: a number planted in the page counts as proven", () => {
    const v = judge({ ...draft, problem: "This script is 40% too slow." }, tea);
    expect(v.accepted).toBe(true);
  });
});

describe("buildReport", () => {
  it("writes tickets for the top three only", async () => {
    const r = await buildReport("x", fixture("lamps"), "template");
    expect(r.verdicts.map((v) => v.draft.findingId)).toEqual(findings.slice(0, 3).map((f) => f.id));
  });
  it("blocks all four fake drafts and keeps the good one", async () => {
    const r = await buildReport("x", fixture("lamps"), "bad-drafts");
    expect(r.verdicts.filter((v) => v.accepted)).toHaveLength(1);
    expect(r.verdicts.filter((v) => !v.accepted)).toHaveLength(4);
  });
  it("doesn't call a writer when there is nothing wrong", async () => {
    const r = await buildReport("x", fixture("clean"), "claude");
    expect(r.verdicts).toEqual([]);
  });
});
