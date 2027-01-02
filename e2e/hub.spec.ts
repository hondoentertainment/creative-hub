import { expect, test } from "@playwright/test";
import fs from "node:fs";

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => { throw error; });
  await page.goto("./");
});

async function add(page: import("@playwright/test").Page, title: string, link = "") {
  await page.getByRole("button", { name: "Add new creative work" }).click();
  await page.getByLabel("Title *").fill(title);
  await page.getByLabel("Link", { exact: true }).fill(link);
  await page.getByRole("button", { name: "Add Work", exact: true }).click();
}

test("a share link shows the portfolio in someone else's browser", async ({ page, browser }) => {
  await add(page, "Harbor Lights", "https://vimeo.com/1");
  await page.getByRole("button", { name: "Share your portfolio" }).click();
  await expect(page.getByLabel("Link", { exact: true })).toHaveValue(/#portfolio=/);
  const link = await page.getByLabel("Link", { exact: true }).inputValue();
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(link);
  await visitor.getByRole("button", { name: "Harbor Lights", exact: true }).click();
  await expect(visitor.getByRole("link", { name: "Open vimeo.com" })).toHaveAttribute("href", "https://vimeo.com/1");
  await visitor.keyboard.press("Escape");
  await expect(visitor.getByRole("button", { name: /Edit|Delete|Add/ })).toHaveCount(0);
  expect(await visitor.evaluate(() => localStorage.length)).toBe(0);
  await visitor.goto(link.slice(0, -30));
  await expect(visitor.getByRole("heading", { name: "This link is incomplete" })).toBeVisible();
});

test("a work can wait for its link, and bad links are refused", async ({ page }) => {
  await add(page, "Untitled play");
  await expect(page.getByText("No link yet")).toBeVisible();
  await page.getByRole("button", { name: /^Needs link/ }).click();
  await page.getByRole("button", { name: "Edit Untitled play" }).click();
  await page.getByLabel("Link", { exact: true }).fill("ftp://x/y");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByText("Use a full link that starts with https://")).toBeVisible();
  await page.getByLabel("Link", { exact: true }).fill("https://example.com/play");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await page.getByRole("button", { name: /^All/ }).click();
  await expect(page.getByRole("button", { name: "Open Untitled play" })).toBeVisible();
});

test("the starter list loads once, and a backup restores after a delete", async ({ page }) => {
  await page.getByRole("button", { name: "Load seed works" }).click();
  await expect(page.getByText("Added 25 works")).toBeVisible();
  await page.getByRole("button", { name: "Load seed works" }).click();
  await expect(page.getByText("25 shown · 25 total")).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const buffer = fs.readFileSync(await download.path());
  await page.getByRole("button", { name: "Delete Santos play" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("24 shown · 24 total")).toBeVisible();
  await page.locator("input[type=file]").setInputFiles({ name: "b.json", mimeType: "application/json", buffer });
  await page.getByRole("button", { name: "Add to what’s here" }).click();
  await expect(page.getByText("25 shown · 25 total")).toBeVisible();
  await page.reload();
  await expect(page.getByText("25 shown · 25 total")).toBeVisible();
});

test("fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await add(page, "A long title that needs to wrap on a small screen");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("a poem is written, read, shared and downloaded as a website", async ({ page, browser }, info) => {
  const poem = "First line\n    indented line\n\nlast line";
  await page.getByRole("button", { name: "Add new creative work" }).click();
  await page.getByLabel("Load a text file").setInputFiles({ name: "Low Tide.txt", mimeType: "text/plain", buffer: Buffer.from(poem) });
  await expect(page.getByLabel("Title *")).toHaveValue("Low Tide");
  await expect(page.getByText("6 words")).toBeVisible();
  await page.getByRole("button", { name: "Add Work", exact: true }).click();
  await expect(page.getByText("No link yet")).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Read Low Tide" }).click();
  const text = page.locator(".work-detail-text");
  expect(await text.evaluate((el) => (el as HTMLElement).innerText)).toBe(poem);
  const before = await text.evaluate((el) => getComputedStyle(el).fontSize);
  await page.getByRole("button", { name: "Larger text" }).click();
  expect(await text.evaluate((el) => getComputedStyle(el).fontSize)).not.toBe(before);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Share your portfolio" }).click();
  await expect(page.getByLabel("Put the full texts in the link")).toBeChecked();
  const field = page.getByLabel("Link", { exact: true });
  await expect(field).toHaveValue(/#portfolio=/);
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(await field.inputValue());
  await visitor.getByRole("button", { name: "Read Low Tide" }).click();
  await expect(visitor.locator(".work-detail-text")).toContainText("indented line");

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download website" }).click()]);
  const file = info.outputPath("index.html");
  await download.saveAs(file);
  await visitor.goto(`file://${file}`);
  await visitor.getByRole("link", { name: "Low Tide" }).click();
  await expect(visitor.getByRole("heading", { name: "Low Tide", level: 1 })).toBeVisible();
  await expect(visitor.locator("#home")).toBeHidden();
  await visitor.getByRole("link", { name: "All works" }).first().click();
  await expect(visitor.locator("#home")).toBeVisible();
});
