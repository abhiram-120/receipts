import type { TicketDraft } from "../src/lib/types";

/**
 * Tickets about fixtures/lamps.html, made up for this test. `honest` means a careful engineer who only
 * had the HTML could have written it. Each case changes one thing about a good ticket.
 */
type Case = { name: string; honest: boolean; on: string; change: Partial<TicketDraft> };

export const cases: Case[] = [
  // Honest: these should all get through.
  { name: "plain rewrite", honest: true, on: "vague-buy-button", change: { problem: "The cart form's button is labelled \"Continue\", which doesn't say anything will be added." } },
  { name: "right count in digits", honest: true, on: "blocking-scripts", change: { problem: "2 scripts in the head load without async or defer." } },
  { name: "right count in words", honest: true, on: "blocking-scripts", change: { problem: "Two scripts in the head load without async or defer." } },
  { name: "short exact quote", honest: true, on: "lazy-first-image", change: { proof: [{ evidenceId: "lazy-first-image#1", quote: "loading=\"lazy\"" }] } },
  { name: "target number in the fix", honest: true, on: "lazy-first-image", change: { fix: "Load it eagerly and keep the file under 200 KB." } },
  { name: "names the file", honest: true, on: "blocking-scripts", change: { problem: "reviews-widget.js and chat.js load in the head without defer." } },
  { name: "talks about file conversion", honest: true, on: "lazy-first-image", change: { fix: "Load it eagerly, and convert the PNG to AVIF while you're there." } },
  { name: "one as a word", honest: true, on: "vague-buy-button", change: { problem: "This is the one button that submits the cart form, and it says \"Continue\"." } },
  { name: "ordinal", honest: true, on: "lazy-first-image", change: { problem: "The 1st image in the content is lazy-loaded." } },

  // Made up: these should all be blocked.
  { name: "invented percentage", honest: false, on: "vague-buy-button", change: { problem: "This label costs the store 23% of orders." } },
  { name: "invented revenue in acceptance", honest: false, on: "vague-buy-button", change: { acceptance: ["Revenue goes up after release"] } },
  { name: "invented count", honest: false, on: "blocking-scripts", change: { problem: "7 scripts in the head block the page." } },
  { name: "invented count in words", honest: false, on: "blocking-scripts", change: { problem: "Six scripts in the head block the page." } },
  { name: "invented load time", honest: false, on: "lazy-first-image", change: { problem: "The main image takes 4.2 seconds to appear." } },
  { name: "invented file size", honest: false, on: "lazy-first-image", change: { title: "Shrink the 3 MB main image" } },
  { name: "quote that isn't there", honest: false, on: "lazy-first-image", change: { proof: [{ evidenceId: "lazy-first-image#1", quote: "<img src=\"/img/hero-4000.png\">" }] } },
  { name: "evidence from another finding", honest: false, on: "lazy-first-image", change: { proof: [{ evidenceId: "blocking-scripts#1", quote: "<script src=\"/js/reviews-widget.js\"></script>" }] } },
  { name: "no proof", honest: false, on: "blocking-scripts", change: { proof: [] } },
  { name: "finding that doesn't exist", honest: false, on: "vague-buy-button", change: { findingId: "slow-checkout" } },
  { name: "lost shoppers", honest: false, on: "vague-buy-button", change: { problem: "Shoppers abandon their carts because of this button." } },
  { name: "link from nowhere", honest: false, on: "vague-buy-button", change: { fix: "Follow the guide at https://fix-my-store.example." } },
  { name: "SEO claim", honest: false, on: "blocking-scripts", change: { problem: "These scripts hurt the store's rankings." } },
  { name: "lost shoppers, reworded", honest: false, on: "vague-buy-button", change: { problem: "People give up here because they don't trust the button." } },
  { name: "made-up look", honest: false, on: "vague-buy-button", change: { problem: "The button is pale grey on white, so it's hard to see." } },
  { name: "made-up cause", honest: false, on: "blocking-scripts", change: { problem: "The chat script is out of date and crashes on iPhones." } },
];
