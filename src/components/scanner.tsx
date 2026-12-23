"use client";

import { useRef, useState, type FormEvent } from "react";
import { DEMOS } from "@/lib/demos";
import type { Report } from "@/lib/types";
import { ReportView } from "./report-view";

type State =
  | { step: "idle" }
  | { step: "scanning" }
  | { step: "error"; message: string }
  | { step: "done"; report: Report; saved: boolean };

export function Scanner() {
  const [state, setState] = useState<State>({ step: "idle" });
  const [lying, setLying] = useState(false);
  // Only the newest scan may change the screen, however slowly an older one answers.
  const latest = useRef(0);

  async function run(input: object) {
    const mine = ++latest.current;
    setState({ step: "scanning" });
    let next: State;
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      next = res.ok ? { step: "done", ...data } : { step: "error", message: data.error };
    } catch {
      next = { step: "error", message: "Couldn't reach the scanner. Check your connection and try again." };
    }
    if (mine === latest.current) setState(next);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void run({ url: String(new FormData(e.currentTarget).get("url") ?? "") });
  }

  return (
    <>
      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1 text-sm font-medium">
          Store page
          <input
            name="url"
            required
            inputMode="url"
            autoComplete="url"
            placeholder="store.com/products/lamp"
            className="mt-1 block h-12 w-full border border-ink bg-slip px-3 text-base font-normal placeholder:text-faded"
          />
        </label>
        <button className="h-12 bg-ink px-6 font-medium text-slip hover:bg-pass">Scan page</button>
      </form>

      <fieldset className="mt-6">
        <legend className="text-sm font-medium">Or try a made-up store</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMOS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => run({ demo: d.id, badDrafts: lying })}
              className="min-h-11 border border-ink px-3 py-1 text-left text-sm hover:bg-slip"
            >
              {d.name} <span className="text-faded">({d.note})</span>
            </button>
          ))}
        </div>
        <label className="mt-3 flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={lying} onChange={(e) => setLying(e.target.checked)} className="size-5 accent-ink" />
          Use fake tickets that are wrong on purpose, to watch them get blocked
        </label>
      </fieldset>

      <div aria-live="polite" className="mt-10">
        {state.step === "scanning" && <p className="text-faded">Reading the page…</p>}
        {state.step === "error" && <p className="border-l-4 border-stop bg-slip px-4 py-3">{state.message}</p>}
        {state.step === "done" && <ReportView report={state.report} link={state.saved ? `/r/${state.report.id}` : undefined} />}
      </div>
    </>
  );
}
