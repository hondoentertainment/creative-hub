import type { CreativeWork } from "./types";
import { readJson, writeJson } from "./store/storage";
import { readWorks } from "./utils/portfolio";

const STORAGE_KEY = "creative-hub-works";

function loadWorks(): CreativeWork[] {
  return readWorks(readJson(STORAGE_KEY)).map((w, i) => (w.order == null ? { ...w, order: i } : w));
}

function saveWorks(works: CreativeWork[]): void {
  writeJson(STORAGE_KEY, works);
}

export function getAllWorks(): CreativeWork[] {
  return loadWorks();
}

export function addWork(work: Omit<CreativeWork, "id" | "createdAt">): CreativeWork {
  const works = loadWorks();
  const maxOrder = works.reduce((m, w) => Math.max(m, w.order ?? -Infinity), -Infinity);
  const newWork: CreativeWork = {
    ...work,
    id: crypto.randomUUID(),
    order: (work.order ?? maxOrder + 1),
    createdAt: new Date().toISOString(),
  };
  works.push(newWork);
  saveWorks(works);
  return newWork;
}

export function updateWork(id: string, updates: Partial<Omit<CreativeWork, "id" | "createdAt">>): CreativeWork | null {
  const works = loadWorks();
  const idx = works.findIndex((w) => w.id === id);
  if (idx < 0) return null;
  works[idx] = { ...works[idx], ...updates };
  saveWorks(works);
  return works[idx];
}

export function deleteWork(id: string): boolean {
  const works = loadWorks();
  const filtered = works.filter((w) => w.id !== id);
  if (filtered.length === works.length) return false;
  saveWorks(filtered);
  return true;
}

export function restoreWork(work: CreativeWork): CreativeWork {
  const works = loadWorks();
  works.push(work);
  saveWorks(works);
  return work;
}

export function getWorkById(id: string): CreativeWork | null {
  return loadWorks().find((w) => w.id === id) ?? null;
}

export function addManyWorks(
  items: Omit<CreativeWork, "id" | "createdAt">[]
): CreativeWork[] {
  const works = loadWorks();
  let nextOrder = works.reduce((m, w) => Math.max(m, w.order ?? -Infinity), -Infinity) + 1;
  const newWorks: CreativeWork[] = items.map((item) => ({
    ...item,
    id: crypto.randomUUID(),
    order: item.order ?? nextOrder++,
    createdAt: new Date().toISOString(),
  }));
  works.push(...newWorks);
  saveWorks(works);
  return newWorks;
}

/** The ids may be a filtered part of the list. Those works trade places; the rest stay put. */
export function reorderWorks(workIds: string[]): void {
  const works = loadWorks();
  const moving = new Set(workIds);
  const byId = new Map(works.map((w) => [w.id, w]));
  const next = workIds.flatMap((id) => byId.get(id) ?? []);
  works.sort((a, b) => a.order! - b.order! || a.createdAt.localeCompare(b.createdAt));
  const ordered = works.map((w) => (moving.has(w.id) ? next.shift()! : w));
  saveWorks(ordered.map((w, i) => ({ ...w, order: i })));
}

export function replaceAllWorks(works: CreativeWork[]): void {
  saveWorks(works);
}
