import { Scanner } from "@/components/scanner";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">No proof, no ticket.</h1>
      <p className="mt-4 max-w-xl text-lg text-faded">
        Paste a store page. You get tickets for its three biggest problems, and each one has to quote the line of HTML
        that proves it. The ones that can&apos;t are thrown out.
      </p>
      <Scanner />
    </main>
  );
}
