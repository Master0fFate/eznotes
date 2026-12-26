import { expect, test } from "@playwright/test";
import { button, saved, skipWelcome, write } from "./workspace";

test("damaged preferences leave existing notes available and preserve the original settings", async ({ page }) => {
  await page.goto("/");
  await skipWelcome(page);
  await write(page, "Checklist", "Custom tasks");
  const body = page.getByLabel("Note body", { exact: true });
  await saved(page);
  await page.evaluate(() => localStorage.setItem("eznotes-store", "{broken"));
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Settings are unavailable");
  await skipWelcome(page);
  await button(page, "Checklist").click();
  await expect(body).toHaveValue("Custom tasks");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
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
  await skipWelcome(page);
  await write(page, "Meeting notes", "Raspberry picking");
  const text = page.getByLabel("Note body", { exact: true });
  await saved(page);
  await page.reload();
  await skipWelcome(page);
  await button(page, "Search notes and commands").click();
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
  await expect(page.getByRole("dialog", { name: "Welcome to EzNotes" })).toBeVisible();
});
