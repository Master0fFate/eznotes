import { expect, test } from "@playwright/test";

test("damaged preferences leave existing notes available and preserve the original settings", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Checklist", exact: true }).click();
  const body = page.getByLabel("Note text", { exact: true });
  await body.fill("Custom tasks");
  await body.press("ControlOrMeta+s");
  await expect(page.getByText("Saved locally at", { exact: false })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("eznotes-store", "{broken"));
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Settings are unavailable");
  await page.getByRole("complementary", { name: "Note library" }).getByRole("button", { name: "Checklist", exact: true }).click();
  await expect(body).toHaveValue("Custom tasks");
  await page.getByRole("button", { name: "Use dark theme" }).click();
  expect(await page.evaluate(() => localStorage.getItem("eznotes-store"))).toBe("{broken");
  expect(await page.pageErrors()).toEqual([]);
});

test("notes can still be saved and searched when preferences and workers are blocked", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("Unavailable", "SecurityError"); },
    });
    Object.defineProperty(window, "Worker", { value: undefined });
  });
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Settings are unavailable");
  await page.getByRole("button", { name: "Meeting notes", exact: true }).click();
  const text = page.getByLabel("Note text", { exact: true });
  await text.fill("Raspberry picking");
  await text.press("ControlOrMeta+s");
  await expect(page.getByText("Saved locally at", { exact: false })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Search notes", exact: true }).click();
  await page.getByRole("combobox", { name: "Search notes and commands" }).fill("Raspb");
  await page.getByRole("option", { name: /Meeting notes/ }).click();
  await expect(text).toHaveValue("Raspberry picking");
  expect(await page.pageErrors()).toEqual([]);
});

test("unavailable IndexedDB shows recovery instructions instead of a blank page", async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("restored")) Object.defineProperty(window, "indexedDB", { value: undefined });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /open the notebook/ })).toBeVisible();
  await expect(page.getByText("Allow site storage", { exact: false })).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("restored", "yes"));
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "A blank page" })).toBeVisible();
});
