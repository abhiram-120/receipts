import * as cheerio from "cheerio";
import type { Evidence, Finding } from "./types";

type $Api = cheerio.CheerioAPI;
type Hit = { snippet: string; facts?: Evidence["facts"] };
type Check = { id: string; weight: number; summary: (n: number) => string; run: ($: $Api) => Hit[] };

const MAX_SNIPPET = 280;
const MAX_EVIDENCE = 3;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const BUY_WORDS = /\b(add|buy|bag|cart|basket|checkout|order|purchase)\b/i;

/** Only looks at things the raw HTML can prove. Nothing here guesses at speed or sales. */
export const CHECKS: Check[] = [
  {
    id: "vague-buy-button",
    weight: 5,
    summary: () => "The button that adds to cart doesn't say so",
    run: ($) =>
      $('form[action*="cart"]')
        .toArray()
        .flatMap((form) => $(form).find('button, input[type="submit"]').toArray())
        .filter((el) => ($(el).attr("type") ?? "submit") === "submit")
        .filter((el) => !BUY_WORDS.test(label($, el)))
        .map((el) => ({ snippet: $.html(el), facts: { label: label($, el) || "(empty)" } })),
  },
  {
    id: "lazy-first-image",
    weight: 5,
    summary: () => "The first image in the page content is lazy-loaded",
    run: ($) => {
      const first = $("main img").first();
      return first.attr("loading") === "lazy" ? [{ snippet: $.html(first) }] : [];
    },
  },
  {
    id: "blocking-scripts",
    weight: 4,
    summary: (n) => `${plural(n, "script")} in the head can block the page from drawing`,
    run: ($) =>
      $("head script[src]")
        .toArray()
        .filter((el) => {
          const a = $(el).attr() ?? {};
          return !("async" in a) && !("defer" in a) && a.type !== "module";
        })
        .map((el) => ({ snippet: $.html(el) })),
  },
  {
    id: "no-product-data",
    weight: 4,
    summary: () => "The page has an add-to-cart form but no Product structured data",
    run: ($) => {
      const form = $('form[action*="cart/add"]').first();
      if (!form.length) return [];
      const hasProduct = $('script[type="application/ld+json"]')
        .toArray()
        .some((el) => /"@type"\s*:\s*(\[[^\]]*)?"Product(Group)?"/.test($(el).text()));
      return hasProduct || $('[itemtype*="schema.org/Product"]').length
        ? []
        : [{ snippet: $.html(form).replace(/>[\s\S]*/, ">") }];
    },
  },
  {
    id: "images-without-size",
    weight: 3,
    summary: (n) => `${plural(n, "image has", "images have")} no width and height, so the layout can jump`,
    run: ($) =>
      $("img")
        .toArray()
        .filter((el) => !$(el).attr("width") || !$(el).attr("height"))
        // An inline aspect-ratio reserves the space too.
        .filter((el) => !/aspect-ratio/.test($(el).attr("style") ?? ""))
        .map((el) => ({ snippet: $.html(el) })),
  },
  {
    id: "images-without-alt",
    weight: 3,
    summary: (n) => `${plural(n, "image has", "images have")} no alt attribute`,
    // alt="" is correct for decoration, so only a missing attribute counts.
    run: ($) =>
      $("img")
        .toArray()
        .filter((el) => $(el).attr("alt") === undefined)
        .map((el) => ({ snippet: $.html(el) })),
  },
  {
    id: "one-size-images",
    weight: 2,
    summary: (n) => `${plural(n, "image sends", "images send")} the same file to phones and desktops`,
    run: ($) =>
      $("main img")
        .toArray()
        .filter((el) => /\.(jpe?g|png)(\?|$)/i.test($(el).attr("src") ?? ""))
        .filter((el) => !$(el).attr("srcset") && !$(el).closest("picture").find("source").length)
        .map((el) => ({ snippet: $.html(el) })),
  },
  {
    id: "unlabelled-fields",
    weight: 3,
    summary: (n) => `${plural(n, "form field has", "form fields have")} no label`,
    run: ($) =>
      $('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), select, textarea')
        .toArray()
        .filter((el) => {
          const e = $(el);
          const id = e.attr("id");
          const labelled = $("label")
            .toArray()
            .some((l) => id !== undefined && $(l).attr("for") === id);
          return !labelled && !e.closest("label").length && !e.attr("aria-label") && !e.attr("aria-labelledby") && !e.attr("title");
        })
        .map((el) => ({ snippet: $.html(el).replace(/>[\s\S]*/, ">") })),
  },
];

function label($: $Api, el: Parameters<$Api>[0]) {
  const e = $(el as never);
  return clean(e.attr("aria-label") || e.text() || e.attr("value") || e.find("img").attr("alt") || "");
}

/** Biggest problems first: the check's weight, plus a little for how often it happens. */
export const score = (f: Pick<Finding, "weight" | "count">) => f.weight + Math.min(f.count, 10) / 10;

export function scan(html: string): Finding[] {
  const $ = cheerio.load(html);
  return CHECKS.flatMap((check): Finding[] => {
    const hits = check.run($);
    if (!hits.length) return [];
    return [
      {
        id: check.id,
        check: check.id,
        summary: check.summary(hits.length),
        weight: check.weight,
        count: hits.length,
        evidence: hits.slice(0, MAX_EVIDENCE).map((h, i) => ({
          id: `${check.id}#${i + 1}`,
          snippet: clean(h.snippet).slice(0, MAX_SNIPPET),
          facts: { ...h.facts, count: hits.length },
        })),
      },
    ];
  }).sort((a, b) => score(b) - score(a));
}
