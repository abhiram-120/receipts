import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { saveReport } from "@/db";
import { isDemo } from "@/lib/demos";
import { fetchPage, PageError } from "@/lib/fetch-page";
import { buildReport } from "@/lib/run";
import type { Writer } from "@/lib/types";

export const maxDuration = 60;

const body = z.union([
  z.object({ demo: z.string(), badDrafts: z.boolean().optional() }),
  z.object({ url: z.string().min(1).max(2000) }),
]);

const fail = (message: string, status: number) => Response.json({ error: message }, { status });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Paste a store's address first.", 400);
  const input = parsed.data;

  try {
    let page: { url: string; html: string };
    let writer: Writer = process.env.ANTHROPIC_API_KEY ? "claude" : "template";
    if ("demo" in input) {
      if (!isDemo(input.demo)) return fail("There's no demo store with that name.", 404);
      page = {
        url: `demo: ${input.demo}`,
        html: await readFile(path.join(process.cwd(), "fixtures", `${input.demo}.html`), "utf8"),
      };
      if (input.badDrafts) writer = "bad-drafts";
    } else {
      page = await fetchPage(input.url);
    }
    const report = await buildReport(page.url, page.html, writer);
    // A report is still useful if it can't be saved. It just has no link to share.
    const saved = await saveReport(report).then(() => true, (err) => (console.error("save failed", err), false));
    return Response.json({ report, saved });
  } catch (err) {
    if (err instanceof PageError) return fail(err.message, 422);
    console.error(err);
    return fail("Something broke while scanning. Try again.", 500);
  }
}
