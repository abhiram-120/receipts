// Scans real public demo shops, to prove the fetcher works outside the fixtures.
import { fetchPage } from "../src/lib/fetch-page";
import { buildReport } from "../src/lib/run";

const shops = process.argv.slice(2);
let failed = false;
for (const shop of shops) {
  try {
    const page = await fetchPage(shop);
    const r = await buildReport(page.url, page.html, "template");
    console.log(`\n${page.url} (${page.html.length} characters)`);
    for (const f of r.findings) console.log(`  - ${f.summary}\n      ${f.evidence[0]!.snippet.slice(0, 140)}`);
    console.log(`  tickets: ${r.verdicts.filter((v) => v.accepted).length} proven, ${r.verdicts.filter((v) => !v.accepted).length} blocked`);
    for (const v of r.verdicts.filter((x) => !x.accepted)) console.log(`      blocked ${v.draft.findingId}: ${v.rejections.map((x) => x.reason).join(" ")}`);
  } catch (err) {
    failed = true;
    console.log(`\n${shop}: ${(err as Error).message}`);
  }
}
if (failed) process.exitCode = 1;
