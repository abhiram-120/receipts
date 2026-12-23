import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { scan } from "@/lib/checks";

const fixture = (n: string) => readFileSync(new URL(`../fixtures/${n}.html`, import.meta.url), "utf8");
const ids = (html: string) => scan(html).map((f) => f.id);

describe("scan", () => {
  it("finds every planted problem on the lamp page, biggest first", () => {
    expect(ids(fixture("lamps"))).toEqual([
      "vague-buy-button", "lazy-first-image", "blocking-scripts", "no-product-data",
      "images-without-size", "images-without-alt", "unlabelled-fields", "one-size-images",
    ]);
  });
  it("finds nothing on the clean page", () => expect(ids(fixture("clean"))).toEqual([]));
  it("finds nothing on an empty page", () => expect(ids("")).toEqual([]));
  it("counts everything but keeps at most three examples", () => {
    const [f] = scan("<img alt='' src=a>".repeat(12));
    expect(f).toMatchObject({ id: "images-without-size", count: 12 });
    expect(f!.evidence).toHaveLength(3);
  });

  it.each([
    ["an empty alt, which is right for decoration", '<img src="a" alt="" width="1" height="1">'],
    ["an inline aspect ratio", '<img src="a" alt="a" style="aspect-ratio: 1">'],
    ["async, defer and module scripts", '<head><script src="a" async></script><script src="b" defer></script><script src="c" type="module"></script></head>'],
    ["a buy button named by aria-label", '<form action="/cart/change"><button aria-label="Add to bag"><svg/></button></form>'],
    ["a plus button that doesn't submit the form", '<form action="/cart/change"><button type="button">+</button></form>'],
    ["a label wrapped around its field", "<label>Email <input></label>"],
  ])("ignores %s", (_, html) => expect(ids(html)).toEqual([]));

  it("reads Product data inside a graph", () => {
    const form = '<form action="/cart/add"><button>Add</button></form>';
    expect(ids(form)).toEqual(["no-product-data"]);
    expect(ids(`${form}<script type="application/ld+json">{"@graph":[{"@type":["Thing","Product"]}]}</script>`)).toEqual([]);
  });
});
