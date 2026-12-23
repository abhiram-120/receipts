import type { Report, Verdict, Writer } from "@/lib/types";

const WRITER: Record<Writer, string> = {
  claude: "Tickets written by Claude",
  template: "Tickets written from templates (no API key set)",
  "bad-drafts": "Fake tickets that are wrong on purpose",
};

export function ReportView({ report, link }: { report: Report; link?: string }) {
  const accepted = report.verdicts.filter((v) => v.accepted);
  const blocked = report.verdicts.filter((v) => !v.accepted);
  const rest = report.findings.slice(3);

  return (
    <section>
      <h2 className="text-2xl font-semibold break-words">
        {report.findings.length === 0
          ? "Nothing to report"
          : `${accepted.length} proven, ${blocked.length} blocked`}
      </h2>
      <p className="mt-1 text-sm wrap-anywhere text-faded">
        {report.url}
        {report.findings.length > 0 && <> · {WRITER[report.writer]}</>}
        {link && (
          <>
            {" · "}
            <a className="text-ink underline" href={link}>
              Link to this report
            </a>
          </>
        )}
      </p>

      {report.findings.length === 0 && (
        <p className="mt-4 max-w-xl">
          None of the eight checks found a problem in this page&apos;s HTML. That isn&apos;t a promise that the page is
          fast or easy to use, because the scanner can&apos;t see either.
        </p>
      )}

      <ul className="mt-6 grid gap-6">
        {accepted.map((v, i) => (
          <Ticket key={i} verdict={v} />
        ))}
      </ul>

      {blocked.length > 0 && (
        <>
          <h3 className="mt-10 text-xl font-semibold">Blocked</h3>
          <ul className="mt-4 grid gap-6">
            {blocked.map((v, i) => (
              <Ticket key={i} verdict={v} />
            ))}
          </ul>
        </>
      )}

      {rest.length > 0 && (
        <>
          <h3 className="mt-10 text-xl font-semibold">Also on the page</h3>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {rest.map((f) => (
              <li key={f.id}>{f.summary}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Ticket({ verdict: { draft, accepted, rejections } }: { verdict: Verdict }) {
  return (
    <li className="slip px-5 pt-5 sm:px-7" data-accepted={accepted}>
      <h4 className="text-lg font-semibold">{draft.title}</h4>

      {!accepted && (
        <ul className="mt-2 space-y-1 font-medium text-stop">
          {rejections.map((r) => (
            <li key={r.rule}>{r.reason}</li>
          ))}
        </ul>
      )}

      <p className="mt-2">{draft.problem}</p>

      {accepted && (
        <>
          <p className="mt-4 text-sm font-medium text-pass">Proof from the page</p>
          <ul className="mt-1 divide-y divide-dashed divide-rule border-y border-dashed border-rule">
            {draft.proof.map((p) => (
              <li key={p.evidenceId} className="py-2 font-till text-[13px] leading-relaxed break-all">
                {p.quote}
              </li>
            ))}
          </ul>
          <p className="mt-4">
            <span className="font-medium">Fix: </span>
            {draft.fix}
          </p>
          <p className="mt-3 font-medium">Done when</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {draft.acceptance.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </>
      )}
    </li>
  );
}
