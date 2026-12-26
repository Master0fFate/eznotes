import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";

import { button, current, openHistory, rename, saved, skipWelcome, text, write } from "./workspace";

async function getDownload(page: Page, name: string) {
  const wait = page.waitForEvent("download");
  await button(page, name).click();
  const file = await wait;
  return { name: file.suggestedFilename(), content: await readFile(await file.path()) };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await skipWelcome(page);
});

test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((e) => e.message)).toEqual([]);
});

test("rapid note switches preserve drafts and search finds the latest edits after reload", async ({ page }) => {
  await write(page, "Coast", "An untouched #travel draft");
  await write(page, "Lake", "Second draft");
  await button(page, "Coast").click();
  await expect(text(page)).toHaveValue("An untouched #travel draft");
  await text(page).fill("Lighthouse walk #travel");
  await button(page, "Lake").click();
  await text(page).fill("Rowing on the lake #onwater");
  await saved(page);
  await page.reload();
  await expect(text(page)).toHaveValue("Rowing on the lake #onwater");
  await page.keyboard.press("ControlOrMeta+k");
  const input = page.getByRole("combobox", { name: "Search notes and commands" });
  await expect(input).toBeFocused();
  await input.fill("light");
  await expect(page.getByRole("option", { name: /Coast/ })).toHaveCount(1);
  await input.press("Enter");
  await expect(text(page)).toHaveValue("Lighthouse walk #travel");
  await button(page, "#travel (1)").click();
  await expect(button(page, "Lake")).toHaveCount(0);
  await button(page, "#travel (1)").click();
  await expect(button(page, "Lake")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+Alt+n");
  await expect(current(page)).toContainText("Quick Note -");
});

test("Markdown formatting, split view, code, math and version restoration", async ({ page }) => {
  await write(page, "Draft", "A paragraph");
  await saved(page);
  await text(page).selectText();
  await text(page).press("ControlOrMeta+b");
  await expect(text(page)).toHaveValue("**A paragraph**");
  await saved(page);
  await openHistory(page);
  await expect(page.getByRole("dialog").getByText("A paragraph", { exact: true })).toBeVisible();
  await button(page, "Restore version").click();
  await expect(text(page)).toHaveValue("A paragraph");
  await text(page).fill("## Heading\n\n<u>Underlined</u> and $2+2$\n\n~~~js\nconst a = 1;\n~~~\n\n- [x] Done");
  await button(page, "Split").click();
  const preview = page.getByRole("article");
  await expect(preview.getByRole("heading", { name: "Heading" })).toBeVisible();
  await expect(preview.locator("u")).toHaveText("Underlined");
  await expect(preview.locator(".katex")).toBeVisible();
  await expect(preview.locator("pre")).toContainText("const a = 1");
  const task = preview.getByRole("checkbox", { name: "Done" });
  await expect(task).toBeChecked();
  await task.uncheck();
  await expect(text(page)).toHaveValue(/- \[ \] Done/);
  await task.focus();
  await page.keyboard.press("Space");
  await expect(task).toBeChecked();
  await expect(task).toBeFocused();
  await expect(text(page)).toHaveValue(/- \[x\] Done/);
  await button(page, "Preview").click();
  await expect(text(page)).toHaveCount(0);
  await button(page, "Edit").click();
  await expect(text(page)).toHaveValue(/Underlined/);
});

test("pin, duplicate, rename, trash, restore and permanent deletion", async ({ page }) => {
  await write(page, "Plan", "Original #project");
  const row = current(page);
  await row.hover();
  await button(page, "Pin note").click();
  await expect(button(page, "Unpin note")).toBeVisible();
  await row.hover();
  await row.getByRole("button", { name: "More actions" }).click();
  await button(page, "Duplicate").click();
  await expect(row).toContainText("Plan (copy)");
  await rename(page, "Copy");
  await row.hover();
  await row.getByRole("button", { name: "Move to trash" }).click();
  await expect(button(page, "Copy")).toHaveCount(0);
  await expect(button(page, "#project (1)")).toBeVisible();
  await button(page, "Trash (1)").click();
  await button(page, "Restore note").click();
  await expect(row).toContainText("Copy");
  await expect(text(page)).toHaveValue("Original #project");
  await row.hover();
  await row.getByRole("button", { name: "Move to trash" }).click();
  await button(page, "Delete forever").click();
  await button(page, "Click again to confirm").click();
  await expect(button(page, "Trash (1)")).toHaveCount(0);
  await expect(button(page, "Plan")).toBeVisible();
});

test("immediate export includes unsaved text, ZIP preserves duplicate names, imports validate before writing", async ({ page }) => {
  await write(page, "Journal", "First");
  const markdown = await getDownload(page, "Export as Markdown");
  expect(markdown.name).toBe("Journal.md");
  expect(markdown.content.toString()).toBe("First");
  await write(page, "Journal", "Second");
  await button(page, "Export / Import").click();
  const archive = await getDownload(page, "Markdown ZIP");
  const zip = await JSZip.loadAsync(archive.content);
  expect(Object.keys(zip.files).sort()).toEqual(["Journal (2).md", "Journal.md"]);
  const bodies = await Promise.all(Object.values(zip.files).map((f) => f.async("string")));
  expect(bodies.sort()).toEqual(["First", "Second"]);
  const backup = await getDownload(page, "JSON Backup");
  const data = JSON.parse(backup.content.toString());
  expect(data.notes).toHaveLength(2);
  const input = page.locator("input[type=file]");
  const messages: string[] = [];
  page.on("dialog", async (dialog) => {
    messages.push(dialog.message());
    await dialog.accept();
  });
  const invalid = { ...data, notes: [{ ...data.notes[0], title: "Not imported" }, { id: "broken" }] };
  await input.setInputFiles({ name: "broken.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(invalid)) });
  await expect.poll(() => messages.join(" ")).toContain("Import failed");
  expect(messages[0]).toContain("matching IDs");
  await expect(button(page, "Not imported")).toHaveCount(0);
  data.notes[0].title = "Restored";
  await input.setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
  await expect.poll(() => messages.join(" ")).toContain("Import successful");
  await expect(button(page, "Restored")).toBeVisible();
  await expect(button(page, "Not imported")).toHaveCount(0);
});

test("original phone navigation, desktop split editor and saved theme", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await button(page, "New note").click();
  await text(page).fill("First task");
  await saved(page);
  await button(page, "Back to notes").click();
  await page.getByRole("treeitem").getByRole("button", { name: "New note" }).click();
  await expect(text(page)).toHaveValue("First task");
  for (const width of [320, 359, 390, 430, 460, 760, 768, 1024, 1120, 1440]) {
    await page.setViewportSize({ width, height: 640 });
    await expect(text(page)).toBeVisible();
    const pane = await text(page).boundingBox();
    expect(pane?.width, String(width)).toBeGreaterThan(220);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width >= 1024) {
      await expect(button(page, "Split")).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByRole("article")).toContainText("First task");
    }
  }
  await page.setViewportSize({ width: 390, height: 740 });
  await button(page, "Settings").click();
  await button(page, "Toggle theme").click();
  await button(page, "Close settings").click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(text(page)).toHaveValue("First task");
});

test("welcome tour creates a single example note and remembers completion", async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem("eznotes-store"));
  await page.reload();
  await button(page, "Create my first note").click();
  await button(page, "Next").click();
  await button(page, "Next").click();
  await button(page, "Start writing").click();
  await expect(text(page)).toHaveValue(/Welcome to EzNotes!/);
  await page.reload();
  await expect(page.getByRole("treeitem")).toHaveCount(1);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(text(page)).toHaveValue(/Welcome to EzNotes!/);
});
