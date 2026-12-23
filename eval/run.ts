import { readFileSync, writeFileSync } from "node:fs";
import { scan } from "../src/lib/checks";
import { judge } from "../src/lib/gate";
import { templateDrafts } from "../src/lib/writers";
import { cases } from "./cases";

const findings = scan(readFileSync(new URL("../fixtures/lamps.html", import.meta.url), "utf8"));
const good = templateDrafts(findings);

export const results = cases.map((c) => {
  const base = good.find((d) => d.findingId === c.on);
  if (!base) throw new Error(`No finding called ${c.on}`);
  const verdict = judge({ ...base, ...c.change }, findings);
  return { name: c.name, honest: c.honest, accepted: verdict.accepted, right: verdict.accepted === c.honest, why: verdict.rejections.map((r) => r.rule) };
});

const honest = results.filter((r) => r.honest);
const fake = results.filter((r) => !r.honest);
const n = (list: typeof results) => list.filter((r) => r.right).length;

for (const r of results) console.log(`${r.right ? "ok  " : "MISS"} ${r.honest ? "honest " : "made up"} ${r.name}${r.why.length ? ` [${r.why.join(", ")}]` : ""}`);
console.log(`\nMade-up tickets blocked: ${n(fake)}/${fake.length}`);
console.log(`Honest tickets let through: ${n(honest)}/${honest.length}`);
writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(results, null, 2) + "\n");
