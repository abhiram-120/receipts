import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { fetchPage, isPublicAddress, parseUrl } from "@/lib/fetch-page";

describe("addresses", () => {
  it.each(["127.0.0.1", "10.0.0.1", "192.168.1.1", "172.16.0.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "nonsense"])(
    "%s is not public", (ip) => expect(isPublicAddress(ip)).toBe(false));
  it.each(["1.1.1.1", "2606:4700:4700::1111"])("%s is public", (ip) => expect(isPublicAddress(ip)).toBe(true));
});

describe("parseUrl", () => {
  it("adds https", () => expect(parseUrl(" store.com/a ").href).toBe("https://store.com/a"));
  it.each(["file:///etc/passwd", "ftp://a.com", "http://127.0.0.1", "http://2130706433/", "http://[::1]/", "https://user:pw@a.com", "https://a.com:8443", "http://"])(
    "refuses %s", (u) => expect(() => parseUrl(u)).toThrow());
});

it("refuses a name that points at this machine", async () => {
  let hits = 0;
  const server = createServer((_, res) => { hits++; res.end("secret"); });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  expect((server.address() as AddressInfo).port).toBeGreaterThan(0);
  await expect(fetchPage("http://localhost/")).rejects.toThrow("public internet");
  expect(hits).toBe(0);
  server.close();
});
