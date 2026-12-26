import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const title = (page: Page) => page.getByLabel("Note title", { exact: true });
const text = (page: Page) => page.getByLabel("Note text", { exact: true });

async function write(page: Page, name: string, value: string) {
  await button(page, "New note").click();
  await expect(title(page)).toHaveValue("");
  await title(page).fill(name);
  await title(page).press("Enter");
  await text(page).fill(value);
}

async function saved(page: Page) {
  await expect(page.getByText("Saved locally at", { exact: false })).toBeVisible();
}

async function getDownload(page: Page, name: string) {
  const wait = page.waitForEvent("download");
  await button(page, name).click();
  const file = await wait;
  return { name: file.suggestedFilename(), content: await readFile(await file.path()) };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A blank page" })).toBeVisible();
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
  await text(page).press("ControlOrMeta+s");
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
  await page.getByRole("button", { name: /^travel 1/ }).click();
  await expect(button(page, "Lake")).toHaveCount(0);
  await button(page, "#travel").click();
  await expect(button(page, "Lake")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+Alt+n");
  await expect(title(page)).toHaveValue(/^Quick note/);
});

test("Markdown formatting, split view, code, math and version restoration", async ({ page }) => {
  await write(page, "Draft", "A paragraph");
  await saved(page);
  await text(page).selectText();
  await text(page).press("ControlOrMeta+b");
  await expect(text(page)).toHaveValue("**A paragraph**");
  await saved(page);
  await button(page, "Version history").click();
  await expect(page.locator(".history-copy")).toHaveText("A paragraph");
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
  await button(page, "Pin note").click();
  await expect(button(page, "Unpin note")).toBeVisible();
  await button(page, "Actions for Plan").click();
  await button(page, "Duplicate").click();
  await expect(title(page)).toHaveValue("Plan (copy)");
  await button(page, "Actions for Plan (copy)").click();
  await button(page, "Rename").click();
  await page.getByLabel("New title").fill("Copy");
  await button(page, "Save title").click();
  await button(page, "Actions for Copy").click();
  await button(page, "Move to trash").click();
  await expect(title(page)).toHaveValue("Plan");
  await expect(page.getByRole("button", { name: /^project 1/ })).toBeVisible();
  await button(page, "Trash 1").click();
  await button(page, "Restore").click();
  await expect(title(page)).toHaveValue("Copy");
  await expect(text(page)).toHaveValue("Original #project");
  await button(page, "Actions for Copy").click();
  await button(page, "Move to trash").click();
  await button(page, "Trash 1").click();
  await button(page, "Delete permanently").click();
  await button(page, "Delete forever").click();
  await expect(page.getByText("Trash is empty.", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button(page, "Plan")).toBeVisible();
});

test("immediate export includes unsaved text, ZIP preserves duplicate names, imports validate before writing", async ({ page }) => {
  await write(page, "Journal", "First");
  const markdown = await getDownload(page, "Export Markdown");
  expect(markdown.name).toBe("Journal.md");
  expect(markdown.content.toString()).toBe("First");
  await write(page, "Journal", "Second");
  await button(page, "Import & export").click();
  const archive = await getDownload(page, "Markdown ZIP One file for each note outside the trash.");
  const zip = await JSZip.loadAsync(archive.content);
  expect(Object.keys(zip.files).sort()).toEqual(["Journal (2).md", "Journal.md"]);
  const bodies = await Promise.all(Object.values(zip.files).map((f) => f.async("string")));
  expect(bodies.sort()).toEqual(["First", "Second"]);
  const backup = await getDownload(page, "JSON backup All notes, trash and version history. Excludes provider keys.");
  const data = JSON.parse(backup.content.toString());
  expect(data.notes).toHaveLength(2);
  const input = page.locator("input[type=file]");
  const invalid = { ...data, notes: [{ ...data.notes[0], title: "Not imported" }, { id: "broken" }] };
  await input.setInputFiles({ name: "broken.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(invalid)) });
  await button(page, "Restore backup").click();
  await expect(page.getByText("Restore failed.", { exact: false })).toBeVisible();
  data.notes[0].title = "Restored";
  await input.setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
  await button(page, "Restore backup").click();
  await expect(page.getByText("Restored 2 notes.")).toBeVisible();
  await button(page, "Close backups").click();
  await expect(button(page, "Restored")).toBeVisible();
  await expect(button(page, "Not imported")).toHaveCount(0);
});

test("phone and tablet layouts keep controls in view and dialogs restore focus", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await button(page, "Checklist").click();
  await expect(text(page)).toHaveValue(/First task/);
  for (const width of [320, 359, 390, 430, 460, 760, 768, 1024, 1120, 1440]) {
    await page.setViewportSize({ width, height: 640 });
    const pane = await text(page).boundingBox();
    expect(pane?.width).toBeGreaterThan(240);
    const overflow = await page.evaluate(() => Array.from(document.querySelectorAll("button, .editor, .formatbar")).filter((el) => {
      const box = el.getBoundingClientRect();
      return box.width && (box.x < -1 || box.right > window.innerWidth + 1);
    }).map((el) => el.getAttribute("aria-label") || el.className));
    expect(overflow, String(width)).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 740 });
  await button(page, "Open library").focus();
  await button(page, "Open library").press("Enter");
  await expect(page.getByRole("dialog", { name: "Library" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button(page, "Open library")).toBeFocused();
  await button(page, "Writing assistant").click();
  await button(page, "Provider settings").click();
  await button(page, "Dark").click();
  await button(page, "Close settings").click();
  await button(page, "Close assistant").click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(title(page)).toHaveValue("Checklist");
});
