# Receipts

**No proof, no ticket.** Paste a store page and get tickets for its three biggest problems. Every ticket has to quote the line of HTML that proves it. The ones that can't are thrown out.

![Scanning a demo store, then watching four wrong tickets get blocked](docs/demo.gif)

An AI that writes tickets will sometimes invent the reason: a lost sale it can't see, a load time nobody measured. This is a small try at stopping that before anyone reads the ticket.

## How it works

1. **Scan.** Eight checks read the page's HTML and save the exact lines they matched. No AI here. ([checks.ts](src/lib/checks.ts))
2. **Rank.** Each check has a weight set by hand. Code picks the top three, not the model.
3. **Write.** Claude turns the findings into tickets. With no API key, plain templates do it. ([writers.ts](src/lib/writers.ts))
4. **Judge.** Plain code checks each ticket and gives the reason for any block. It never calls a model. ([gate.ts](src/lib/gate.ts))

A ticket is blocked if it:

- quotes nothing, or quotes something that isn't on the page
- claims a number in its title or problem that isn't in the evidence it cites
- mentions sales, conversion, traffic or rankings, which HTML can't show
- adds a link that isn't in the evidence
- is about a problem the scan never found

## How well the judge works

`npm run eval` gives it 25 tickets about one demo page.

| | Right |
|---|---|
| Made-up tickets blocked | 13 of 16 |
| Honest tickets let through | 8 of 9 |

These cases were written alongside the rules and for one page, so expect it to do worse on tickets it hasn't seen.

**What it gets wrong:**

- "People give up here because they don't trust the button" gets through. The rules catch words, and this lie doesn't use any of them.
- "The button is pale grey on white" gets through too. The quote is real, but it doesn't show the colour.
- An honest ticket that says "convert the PNG to AVIF" is blocked, because "convert" looks like a sales claim.
- If the page itself contains a number, a ticket can repeat it. There's a test marked `KNOWN GAP` for this.

A quote proves the line exists. It doesn't prove the sentence next to it. The next step I'd try is a second model that sees only the quote and the claim, and has to say whether one supports the other.

## Not tested

- **Claude's own tickets.** The Claude path is written and type-checked, but it hasn't been run with a real key yet. The numbers above are about the judge, not the model.
- **Pages built in the browser.** The scanner reads the HTML the server sends, so it misses anything JavaScript adds later.
- **Speed.** It never measures load time, so it never claims one.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000, no key needed
npm test               # 50 unit tests
npm run eval           # the table above
npm run scan -- https://demo.vercel.store/
npm run build && npm run e2e   # browser tests, needs Chrome
```

To use Claude, copy `.env.example` to `.env.local` and add a key.

The scan box accepts any address, so the server refuses private ones, checks again at the moment it connects, and caps size, time and redirects. There's no rate limit yet. Add one before putting this online.

**Stack:** TypeScript, Next.js 16, React 19, Tailwind CSS, Vercel AI SDK, Drizzle with SQLite or Turso, Vitest, Playwright, GitHub Actions.

Built with Claude Code. The demo stores are made up.
