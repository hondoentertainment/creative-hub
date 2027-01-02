import type { Collection, CreativeWork, WorkLink } from "../types";
import type { AboutData } from "../store/aboutStore";
import { WORK_TYPES } from "../types";
import { cleanText } from "./reading";
import { cleanUrl, isWebUrl } from "./links";

export interface Portfolio {
  works: CreativeWork[];
  collections: Collection[];
  about: AboutData;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim() : undefined;

function readLinks(value: unknown): WorkLink[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((l) => {
    if (!isObject(l) || !isWebUrl(l.url)) return [];
    const url = l.url.trim();
    return [{ label: text(l.label) ?? url, url }];
  });
}

function readWork(value: unknown): CreativeWork | null {
  if (!isObject(value)) return null;
  const title = text(value.title);
  if (!title) return null;
  const links = readLinks(value.links);
  const tags = Array.isArray(value.tags)
    ? value.tags.filter((t): t is string => typeof t === "string" && t.trim() !== "")
    : [];
  const created = typeof value.createdAt === "string" ? Date.parse(value.createdAt) : NaN;
  return {
    id: text(value.id) ?? crypto.randomUUID(),
    title,
    description: text(value.description),
    type: WORK_TYPES.find((t) => t === value.type) ?? "Other",
    text: cleanText(value.text),
    driveUrl: cleanUrl(value.driveUrl),
    links: links.length ? links : undefined,
    thumbnailUrl: isWebUrl(value.thumbnailUrl) ? value.thumbnailUrl.trim() : undefined,
    featured: value.featured === true,
    order: typeof value.order === "number" ? value.order : undefined,
    tags: tags.length ? tags : undefined,
    createdAt: Number.isNaN(created) ? new Date().toISOString() : (value.createdAt as string),
  };
}

export function readWorks(value: unknown): CreativeWork[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap((item) => {
    const work = readWork(item);
    if (!work) return [];
    if (seen.has(work.id)) work.id = crypto.randomUUID();
    seen.add(work.id);
    return [work];
  });
}

export function readCollections(value: unknown): Collection[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((c) => {
    if (!isObject(c) || !text(c.name)) return [];
    const ids = Array.isArray(c.workIds) ? c.workIds.filter((id): id is string => typeof id === "string") : [];
    return [{ id: text(c.id) ?? crypto.randomUUID(), name: text(c.name)!, workIds: ids }];
  });
}

export function readAbout(value: unknown): AboutData {
  if (!isObject(value)) return {};
  const links = readLinks(value.links);
  return {
    name: text(value.name),
    bio: text(value.bio),
    email: text(value.email),
    photoUrl: isWebUrl(value.photoUrl) ? value.photoUrl.trim() : undefined,
    links: links.length ? links : undefined,
  };
}

/** Reads a backup or shared portfolio. Backups made before version 2 hold only works. */
export function readPortfolio(data: unknown): Portfolio | null {
  const source = Array.isArray(data) ? { works: data } : data;
  if (!isObject(source) || !Array.isArray(source.works)) return null;
  return {
    works: readWorks(source.works),
    collections: readCollections(source.collections),
    about: readAbout(source.about),
  };
}

const workKey = (w: CreativeWork) =>
  JSON.stringify([w.title.toLowerCase(), w.type, w.driveUrl, w.description ?? ""]);

/**
 * Adds what is missing. A work is already there when its id and title match, or when its title,
 * type, link and description all do. Description counts because a play and a screenplay can share a title.
 */
export function mergePortfolios(current: Portfolio, incoming: Portfolio): Portfolio & { added: number } {
  const works = [...current.works];
  const known = new Map(works.map((w) => [workKey(w), w.id]));
  const titles = new Map(works.map((w) => [w.id, w.title]));
  const newId = new Map<string, string>();
  let order = works.reduce((max, w) => Math.max(max, w.order ?? -1), -1);
  for (const work of incoming.works) {
    const match = titles.get(work.id) === work.title ? work.id : known.get(workKey(work));
    if (match) {
      // A backup can carry the text of a work that is listed here without it.
      const at = works.findIndex((w) => w.id === match);
      if (work.text && !works[at].text) works[at] = { ...works[at], text: work.text };
      newId.set(work.id, match);
      continue;
    }
    const id = titles.has(work.id) ? crypto.randomUUID() : work.id;
    newId.set(work.id, id);
    titles.set(id, work.title);
    known.set(workKey(work), id);
    works.push({ ...work, id, order: ++order });
  }
  const collections = current.collections.map((c) => ({ ...c, workIds: [...c.workIds] }));
  for (const theirs of incoming.collections) {
    const workIds = theirs.workIds.flatMap((id) => newId.get(id) ?? []);
    const ours = collections.find((c) => c.name.toLowerCase() === theirs.name.toLowerCase());
    if (ours) ours.workIds = [...new Set([...ours.workIds, ...workIds])];
    else {
      const taken = collections.some((c) => c.id === theirs.id);
      collections.push({ id: taken ? crypto.randomUUID() : theirs.id, name: theirs.name, workIds });
    }
  }
  const hasAbout = Object.values(current.about).some((v) => (Array.isArray(v) ? v.length : v));
  return {
    works,
    collections,
    about: hasAbout ? current.about : incoming.about,
    added: works.length - current.works.length,
  };
}

// A shared portfolio travels in the part of the address after "#", which browsers do not send
// to the server. That keeps sharing free of accounts and storage.
const HASH_KEY = "#portfolio=";

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeShareHash(portfolio: Portfolio): Promise<string> {
  const works = portfolio.works.map((w) => ({ ...w, order: undefined }));
  const shared = new Set(works.map((w) => w.id));
  const collections = portfolio.collections
    .map((c) => ({ ...c, workIds: c.workIds.filter((id) => shared.has(id)) }))
    .filter((c) => c.workIds.length);
  const json = JSON.stringify({ version: 2, works, collections, about: portfolio.about });
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"));
  let binary = "";
  for (const byte of packed) binary += String.fromCharCode(byte);
  return HASH_KEY + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function isShareHash(hash: string): boolean {
  return hash.startsWith(HASH_KEY);
}

export async function decodeShareHash(hash: string): Promise<Portfolio | null> {
  if (!isShareHash(hash)) return null;
  try {
    const binary = atob(hash.slice(HASH_KEY.length).replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = await pipe(Uint8Array.from(binary, (c) => c.charCodeAt(0)), new DecompressionStream("deflate-raw"));
    return readPortfolio(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}
