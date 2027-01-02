import { downloadFile } from "./download";
import type { Portfolio } from "./portfolio";
import { readPortfolio } from "./portfolio";

const EXPORT_FILENAME = "creative-hub-backup.json";

export function buildExport(portfolio: Portfolio): string {
  return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), ...portfolio }, null, 2);
}

export function exportToJson(portfolio: Portfolio): void {
  downloadFile(EXPORT_FILENAME, "application/json", buildExport(portfolio));
}

export function parseImportFile(raw: string): Portfolio | { error: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { error: "That file isn’t valid JSON." };
  }
  const portfolio = readPortfolio(data);
  if (!portfolio) return { error: "That file isn’t a Creative Hub backup." };
  if (!portfolio.works.length) return { error: "That file has no works in it." };
  return portfolio;
}
