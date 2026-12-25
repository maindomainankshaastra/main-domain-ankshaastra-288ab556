import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

describe("website Meta pixel allowlist", () => {
  it("blocks the unwanted GTM pixel and its duplicate PageView", () => {
    const html = readFileSync("index.html", "utf8");
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    const browser: any = {};
    const document = {
      createElement: () => ({}),
      getElementsByTagName: () => [{ parentNode: { insertBefore: () => undefined } }],
    };
    browser.window = browser;
    browser.document = document;
    runInNewContext(script!, browser);
    browser.fbq("init", "815303808112215");
    browser.fbq("track", "PageView");
    browser.fbq("trackSingle", "815303808112215", "Purchase", { value: 827 });
    expect(browser.fbq.queue.map((args: IArguments) => Array.from(args))).toEqual([
      ["init", "1746233187117539", {}, { agent: "lovable" }], ["track", "PageView"],
    ]);
    const delivered: unknown[][] = [];
    browser.fbq.callMethod = (...args: unknown[]) => delivered.push(args);
    browser.fbq("init", "815303808112215");
    browser.fbq("track", "Purchase", { value: 827, currency: "INR" });
    expect(delivered).toEqual([["track", "Purchase", { value: 827, currency: "INR" }]]);
  });
});