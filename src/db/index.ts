import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Report } from "@/lib/types";

const reports = sqliteTable("reports", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  createdAt: text("created_at").notNull(),
  body: text("body", { mode: "json" }).$type<Report>().notNull(),
});

let ready: Promise<ReturnType<typeof drizzle>> | undefined;

function db() {
  ready ??= (async () => {
    const client = createClient({
      url: process.env.DATABASE_URL || "file:receipts.db",
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    });
    await client.execute(
      "CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, url TEXT NOT NULL, created_at TEXT NOT NULL, body TEXT NOT NULL)",
    );
    return drizzle(client);
  })().catch((err) => {
    ready = undefined;
    throw err;
  });
  return ready;
}

export async function saveReport(report: Report) {
  await (await db()).insert(reports).values({ id: report.id, url: report.url, createdAt: report.createdAt, body: report });
}

export async function loadReport(id: string): Promise<Report | undefined> {
  const [row] = await (await db()).select().from(reports).where(eq(reports.id, id)).limit(1);
  return row?.body;
}
