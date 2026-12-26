import { expect, test } from "@playwright/test";

test("upgrade an existing notebook, search beyond the visible page, and retain the newest 50 versions", async ({ page }) => {
  await page.route("**/old-notebook", (route) => route.fulfill({ contentType: "text/html", body: "<title>Fixture</title>" }));
  await page.goto("/old-notebook");
  // Dexie multiplies schema numbers by ten for the native IndexedDB version.
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("eznotes-db", 20);
    open.onerror = () => reject(open.error);
    open.onupgradeneeded = () => {
      const db = open.result;
      const create = (name: string, keys: string[]) => {
        const store = db.createObjectStore(name, { keyPath: "id" });
        for (const key of keys) store.createIndex(key, key, { multiEntry: key === "tags" });
        return store;
      };
      create("notebooks", ["parentId", "order", "updatedAt"]);
      db.createObjectStore("settings", { keyPath: "key" });
      const versions = create("versions", ["noteId", "createdAt"]);
      const notes = create("notes", ["parentId", "notebookId", "order", "updatedAt", "tags", "pinned", "favorite", "trashedAt"]);
      for (let i = 0; i < 1200; i++) {
        notes.add({
          id: "n-" + i, title: "Entry " + i, body: i === 9 ? "Huckleberries" : "An older entry " + i,
          createdAt: i + 1, updatedAt: i + 1, order: i, pinned: false, favorite: false, tags: [],
        });
      }
      for (let i = 1; i <= 50; i++) {
        versions.add({ id: "v-" + i, noteId: "n-9", createdAt: i, description: "Manual edit", body: "Version " + i });
      }
    };
    open.onsuccess = () => { open.result.close(); resolve(); };
  }));

  await page.goto("/");
  await expect(page.locator(".note-link")).toHaveCount(60);
  await page.getByRole("button", { name: "Search notes", exact: true }).click();
  const search = page.getByRole("combobox", { name: "Search notes and commands" });
  await search.fill("Huckleberries");
  await page.getByRole("option", { name: /Entry 9/ }).click();
  const text = page.getByLabel("Note text", { exact: true });
  await expect(text).toHaveValue("Huckleberries");
  await text.fill("Wild blueberries");
  await page.getByRole("button", { name: "Version history" }).click();
  const history = page.getByRole("dialog", { name: "Version history" });
  await expect(history.locator("select option")).toHaveCount(50);
  await expect(history.locator(".history-copy")).toHaveText("Huckleberries");
  await history.getByRole("combobox").selectOption("v-2");
  await expect(history.locator(".history-copy")).toHaveText("Version 2");
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(text).toHaveValue("Wild blueberries");
  await expect(page.locator(".note-link")).toHaveCount(60);
  expect(await page.pageErrors()).toEqual([]);
});
