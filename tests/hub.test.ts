import { beforeEach, describe, expect, it, vi } from "vitest";
import seed from "../public/creative-works-seed.json";
import * as store from "../src/store";
import { onSaveFailed } from "../src/store/storage";
import type { CreativeWork } from "../src/types";
import { parseBulkInput } from "../src/utils/bulkParse";
import { buildExport, parseImportFile } from "../src/utils/exportImport";
import { cleanUrl, linkLabel, needsLink } from "../src/utils/links";
import type { Portfolio } from "../src/utils/portfolio";
import { cleanText, readingTime } from "../src/utils/reading";
import { buildSite } from "../src/utils/site";
import { decodeShareHash, encodeShareHash, mergePortfolios } from "../src/utils/portfolio";

const work = (id: string, extra: Partial<CreativeWork> = {}): CreativeWork => ({
  id, title: id, type: "Writing", driveUrl: `https://docs.google.com/document/d/${id}`,
  createdAt: "2026-01-01T00:00:00.000Z", order: 0, ...extra,
});
const portfolio = (works: CreativeWork[], extra: Partial<Portfolio> = {}): Portfolio => ({
  works, collections: [], about: {}, ...extra,
});

let saved: Map<string, string>;
beforeEach(() => {
  saved = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => void saved.set(k, v),
  });
});

describe("links", () => {
  it("keeps web links and drops code, junk and stand-ins", () => {
    expect(cleanUrl(" https://youtu.be/x ")).toBe("https://youtu.be/x");
    expect(cleanUrl("javascript:alert(1)")).toBe("");
    expect(cleanUrl("notes.docx")).toBe("");
    expect(cleanUrl("https://docs.google.com/document/d/placeholder")).toBe("");
    expect(linkLabel("https://www.youtube.com/watch?v=1")).toBe("Open youtube.com");
  });
  it("the starter list has titles only, so nothing opens a dead page", () => {
    const parsed = parseImportFile(JSON.stringify(seed)) as Portfolio;
    expect(parsed.works).toHaveLength(25);
    expect(parsed.works.every(needsLink)).toBe(true);
  });
});

describe("sharing", () => {
  it("carries works, collections and profile through a link", async () => {
    const mine = portfolio([work("a", { title: "Café “noir” 🎭", tags: ["play"] })], {
      collections: [{ id: "c", name: "Plays", workIds: ["a", "gone"] }, { id: "d", name: "Empty", workIds: [] }],
      about: { name: "Sam" },
    });
    const hash = await encodeShareHash(mine);
    expect(hash).toMatch(/^#portfolio=[\w-]+$/);
    const read = await decodeShareHash(hash);
    expect(read?.works[0]).toMatchObject({ title: "Café “noir” 🎭", tags: ["play"] });
    expect(read?.collections).toEqual([{ id: "c", name: "Plays", workIds: ["a"] }]);
    expect(read?.about.name).toBe("Sam");
  });
  it("rejects a cut link and cleans a hostile one", async () => {
    const hash = await encodeShareHash(portfolio([work("a", { driveUrl: "javascript:alert(1)" })]));
    expect((await decodeShareHash(hash))?.works[0].driveUrl).toBe("");
    expect(await decodeShareHash(hash.slice(0, 40))).toBeNull();
  });
});

describe("backups", () => {
  it("round trips everything and still reads version 1 files", () => {
    const mine = portfolio([work("a")], { collections: [{ id: "c", name: "Plays", workIds: ["a"] }], about: { bio: "Hi" } });
    expect(parseImportFile(buildExport(mine))).toMatchObject({ collections: mine.collections, about: { bio: "Hi" } });
    expect(parseImportFile(JSON.stringify({ version: 1, works: [work("a")] }))).toMatchObject({ works: [{ id: "a" }] });
    expect(parseImportFile("{")).toHaveProperty("error");
    expect(parseImportFile('{"works":[]}')).toHaveProperty("error");
  });
  it("adding a backup twice adds nothing the second time and keeps collections joined up", () => {
    const mine = portfolio([work("a")], { collections: [{ id: "c1", name: "Plays", workIds: ["a"] }] });
    const theirs = portfolio([work("a", { title: "Different" }), work("b")], {
      collections: [{ id: "c1", name: "plays", workIds: ["a", "b"] }, { id: "c1", name: "New", workIds: ["b"] }],
    });
    const once = mergePortfolios(mine, theirs);
    expect(once.added).toBe(2);
    expect(new Set(once.works.map((w) => w.id)).size).toBe(3);
    const different = once.works.find((w) => w.title === "Different")!;
    expect(once.collections[0].workIds).toEqual(["a", different.id, "b"]);
    expect(once.collections[1].name).toBe("New");
    expect(mergePortfolios(once, theirs).added).toBe(0);
  });
});

describe("store", () => {
  it("reordering a filtered list leaves hidden works in place", () => {
    store.replaceAllWorks(["a", "x", "b", "y"].map((id, order) => work(id, { order })));
    store.reorderWorks(["b", "a"]);
    const ids = store.getAllWorks().sort((p, q) => p.order! - q.order!).map((w) => w.id);
    expect(ids).toEqual(["b", "x", "a", "y"]);
  });
  it("survives damaged storage and reports a failed save", () => {
    saved.set("creative-hub-works", '{"not":"a list"}');
    expect(store.getAllWorks()).toEqual([]);
    const failed = vi.fn();
    const stop = onSaveFailed(failed);
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("full"); } });
    store.addWork({ title: "t", type: "Art", driveUrl: "" });
    expect(failed).toHaveBeenCalledOnce();
    stop();
  });
});

it("bulk add takes pipes, tabs, commas and any web link", () => {
  const { valid, invalid } = parseBulkInput(
    "One | Music | https://soundcloud.com/a\nTwo\thttps://vimeo.com/1\nThree, Art, https://example.com/x?a=1,2\nhttps://drive.google.com/file/d/1\nNo link here | Writing | soon"
  );
  expect(valid.map((v) => [v.title, v.type, v.driveUrl])).toEqual([
    ["One", "Music", "https://soundcloud.com/a"],
    ["Two", "Other", "https://vimeo.com/1"],
    ["Three", "Art", "https://example.com/x?a=1,2"],
    ["Untitled", "Other", "https://drive.google.com/file/d/1"],
  ]);
  expect(invalid).toHaveLength(1);
});

describe("full texts", () => {
  const poem = "  One\n\n    two <b>&\n";
  it("keep their line breaks and indents through a link and a backup", async () => {
    const mine = portfolio([work("a", { text: poem, driveUrl: "" })]);
    const read = await decodeShareHash(await encodeShareHash(mine));
    expect(read?.works[0].text).toBe("  One\n\n    two <b>&");
    expect((parseImportFile(buildExport(mine)) as Portfolio).works[0].text).toBe(read?.works[0].text);
    expect(needsLink(mine.works[0])).toBe(false);
    expect(cleanText(" \r\n\r\n  a\r\nb ")).toBe("  a\nb");
    expect(cleanText("  \n ")).toBeUndefined();
    expect(readingTime("word ".repeat(690))).toBe("3 min read");
  });
  it("fill in a work that was listed without one, and never replace one", () => {
    const merged = mergePortfolios(portfolio([work("a"), work("b", { text: "mine" })]), portfolio([work("a", { text: "new" }), work("b", { text: "theirs" })]));
    expect(merged.works.map((w) => w.text)).toEqual(["new", "mine"]);
    expect(merged.added).toBe(0);
  });
});

describe("website", () => {
  it("lists each work once and lets nothing in the portfolio become code", () => {
    const html = buildSite(portfolio(
      [
        work("a", { title: "<script>alert(1)</script>", featured: true, text: "</div><img src=x onerror=alert(1)>", order: 1 }),
        work("b", { title: "Plain", driveUrl: "javascript:alert(1)", links: [{ label: "x", url: 'https://e.com/"onclick="x' }], order: 0 }),
      ],
      { collections: [{ id: "c", name: "Plays & more", workIds: ["a", "b"] }], about: { name: "Sam", email: 's"x@example.com' } },
    ));
    expect(html).not.toMatch(/<script|<img|javascript:|"onclick/);
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain("<h2>Plays &amp; more</h2>");
    expect(html).toContain('<a href="#work-2">&lt;script&gt;');
    expect(html).not.toContain("More works");
  });
});
