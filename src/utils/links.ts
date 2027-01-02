import type { CreativeWork } from "../types";

/** Only http and https links are ever opened, so a shared or imported file can't run code. */
export function isWebUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const { protocol } = new URL(value.trim());
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/** The starter list shipped with stand-in Drive addresses that open nothing. */
function isPlaceholder(url: string): boolean {
  return /\/d\/placeholder\/?$/.test(url.trim());
}

export function cleanUrl(value: unknown): string {
  return isWebUrl(value) && !isPlaceholder(value) ? value.trim() : "";
}

export function needsLink(work: CreativeWork): boolean {
  return !work.text && !work.driveUrl && !work.links?.length;
}

export function linkLabel(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, "");
  if (host === "drive.google.com") return "Open in Drive";
  if (host === "docs.google.com") return "Open in Google Docs";
  return `Open ${host}`;
}
