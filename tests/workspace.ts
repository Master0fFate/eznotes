import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const text = (page: Page) => page.getByLabel("Note body", { exact: true });
export const current = (page: Page) => page.getByRole("treeitem", { selected: true });

export async function skipWelcome(page: Page) {
  await button(page, "Skip").click();
  await expect(page.getByRole("dialog", { name: "Welcome to EzNotes" })).toHaveCount(0);
}

export async function rename(page: Page, name: string) {
  const row = current(page);
  await row.hover();
  await row.getByRole("button", { name: "More actions" }).click();
  page.once("dialog", (prompt) => prompt.accept(name));
  // Exercise the original menu's keyboard path. The popover can overlap
  // the next row's pin control during pointer navigation.
  await button(page, "Rename").press("Enter");
  await expect(row.getByRole("button", { name, exact: true })).toBeVisible();
}

export async function write(page: Page, name: string, value: string) {
  await button(page, "New note").first().click();
  await expect(text(page)).toHaveValue("");
  await rename(page, name);
  await text(page).fill(value);
}

// Wait for an actual IndexedDB commit. The original status bar shows only
// the time of the most recent write and has no separate pending state.
export async function saved(page: Page) {
  const expected = await text(page).inputValue();
  await text(page).press("ControlOrMeta+s");
  await expect.poll(() => page.evaluate((body) =>
    new Promise<boolean>((resolve, reject) => {
      const request = indexedDB.open("eznotes-db");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const get = db.transaction("notes").objectStore("notes").getAll();
        get.onsuccess = () => resolve(get.result.some((n) => n.body === body && !n.trashedAt));
        get.onerror = () => reject(get.error);
        db.close();
      };
    }), expected)).toBe(true);
}

export async function openHistory(page: Page) {
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox", { name: "Search notes and commands" }).fill("version history");
  await page.getByRole("option", { name: /Version history/ }).click();
  await expect(page.getByRole("dialog", { name: "Version history" })).toBeVisible();
}
