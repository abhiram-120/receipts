import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import ipaddr from "ipaddr.js";
import { Agent, fetch } from "undici";

const MAX_BYTES = 5_000_000;
const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 12_000;

export class PageError extends Error {}

export const isPublicAddress = (ip: string) => {
  try {
    return ipaddr.process(ip).range() === "unicast";
  } catch {
    return false;
  }
};

/**
 * Anyone can type a URL here, so the server must never be talked into reading its own network.
 * The check runs at connection time on the address actually used, so a name that changes its
 * answer between a check and the request gains nothing.
 */
const publicOnly = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      dnsLookup(hostname, { ...options, all: true }, (err, found) => {
        const addresses = (found ?? []) as LookupAddress[];
        if (err) return callback(err, "", 4);
        if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
          return callback(new PageError("That address isn't on the public internet.") as NodeJS.ErrnoException, "", 4);
        }
        if (options.all) return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, addresses);
        callback(null, addresses[0]!.address, addresses[0]!.family);
      });
    },
  },
});

export function parseUrl(input: string): URL {
  const text = input.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[\w.-]+:\d/.test(text) ? text : `https://${text}`);
  } catch {
    throw new PageError("That doesn't look like a web address.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new PageError("Only http and https pages work.");
  if (url.username || url.password) throw new PageError("Remove the username and password from the address.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new PageError("Only the normal web ports work.");
  // DNS lookup is skipped for a bare IP address, so it has to be checked here.
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (ipaddr.isValid(host) && !isPublicAddress(host)) throw new PageError("That address isn't on the public internet.");
  return url;
}

export async function fetchPage(input: string): Promise<{ url: string; html: string }> {
  let url = parseUrl(input);
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await fetch(url, {
        dispatcher: publicOnly,
        redirect: "manual",
        signal,
        headers: { "user-agent": "ReceiptsBot/1.0 (+https://github.com/abhiram-120/receipts)", accept: "text/html" },
      });
      const next = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && next) {
        await res.body?.cancel();
        url = parseUrl(new URL(next, url).href);
        continue;
      }
      if (!res.ok) throw new PageError(`The store answered with an error (${res.status}).`);
      if (!/html/i.test(res.headers.get("content-type") ?? "")) throw new PageError("That address isn't a web page.");
      return { url: url.href, html: await readCapped(res.body) };
    }
    throw new PageError("The store redirected too many times.");
  } catch (err) {
    if (err instanceof PageError) throw err;
    const cause = (err as { cause?: unknown }).cause;
    if (cause instanceof PageError) throw cause;
    if (signal.aborted) throw new PageError("The store took too long to answer.");
    throw new PageError("Couldn't reach that store.");
  }
}

async function readCapped(body: AsyncIterable<Uint8Array> | null): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) throw new PageError("That page is too big to scan.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
