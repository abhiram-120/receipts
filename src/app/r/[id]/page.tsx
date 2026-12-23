import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportView } from "@/components/report-view";
import { loadReport } from "@/db";

export default async function SavedReport({ params }: { params: Promise<{ id: string }> }) {
  const report = await loadReport((await params).id);
  if (!report) notFound();
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href="/" className="underline">
        Scan another page
      </Link>
      <div className="mt-6">
        <ReportView report={report} />
      </div>
    </main>
  );
}
