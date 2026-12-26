import { expect, test, type Page } from "@playwright/test";
import { skipWelcome, text, write } from "./workspace";

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

async function simulateProvider(page: Page, waitForReply?: Promise<void>) {
  const calls: string[] = [];
  await page.route("https://provider.test/v1/**", async (route) => {
    const req = route.request();
    calls.push(req.postData() ?? "");
    if (req.url().endsWith("/models")) {
      await route.fulfill({ json: { data: [{ id: "local-example" }] } });
    } else {
      await waitForReply;
      const deltas = ["A short ", "response."].map((content) =>
        "data: " + JSON.stringify({ choices: [{ delta: { content } }] }) + "\n\n");
      await route.fulfill({ contentType: "text/event-stream", body: deltas.join("") + "data: [DONE]" });
    }
  });
  return calls;
}

async function openConfiguredNote(page: Page) {
  await page.goto("/");
  await skipWelcome(page);
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem("eznotes-store")!);
    const ai = prefs.state.settings.ai;
    ai.defaultProvider = "openai-compatible";
    ai.providers[ai.defaultProvider] = { baseUrl: "https://provider.test/v1", model: "local-example" };
    localStorage.setItem("eznotes-store", JSON.stringify(prefs));
  });
  await page.reload();
  await write(page, "Notes", "Only include when selected");
}

test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((e) => e.message)).toEqual([]);
});

test("settings stay idle until asked and chat omits unselected context", async ({ page }) => {
  const calls = await simulateProvider(page);
  await page.goto("/");
  await skipWelcome(page);
  await write(page, "Notes", "Only include when selected");
  await click(page, "Settings");
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await dialog.getByRole("button", { name: "OpenAI", exact: true }).click();
  await dialog.getByRole("button", { name: "OpenAI Compatible" }).click();
  await dialog.getByLabel("Base URL").fill("https://provider.test/v1");
  expect(calls).toHaveLength(0);
  await click(page, "Test Connection");
  await expect(dialog.getByRole("status")).toContainText("Connected");
  await click(page, "Close settings");
  await page.reload();
  await expect(text(page)).toHaveValue("Only include when selected");
  await click(page, "Toggle AI Assistant");
  const panel = page.getByRole("complementary", { name: "AI Assistant" });
  const provider = (name: string) => panel.getByRole("button", { name, exact: true });
  await provider("OpenAI").click();
  await provider("OpenAI Compatible").click();
  const input = page.getByRole("textbox", { name: "Message", exact: true });
  await input.fill("Help");
  expect(calls).toHaveLength(1);
  await click(page, "Send");
  await expect(page.getByText("A short response.", { exact: true })).toBeVisible();
  expect(calls[1]).not.toContain("Only include when selected");
});

test("attachments and selected context stay within the current provider session", async ({ page }) => {
  const calls = await simulateProvider(page);
  await openConfiguredNote(page);
  await click(page, "Toggle AI Assistant");
  const panel = page.getByRole("complementary", { name: "AI Assistant" });
  const provider = (name: string) => panel.getByRole("button", { name, exact: true });
  const input = page.getByRole("textbox", { name: "Message", exact: true });
  await click(page, "Include Notes");
  await input.fill("Read this");
  await panel.locator("input[type=file]").setInputFiles({
    name: "transcript.txt", mimeType: "text/plain", buffer: Buffer.from("The meeting was postponed."),
  });
  await click(page, "Send");
  await expect(page.getByText("A short response.", { exact: true })).toHaveCount(1);
  expect(calls[0]).toContain("Only include when selected");
  expect(calls[0]).toContain("The meeting was postponed.");
  await provider("OpenAI Compatible").click();
  await provider("Ollama").click();
  await expect(page.getByText("A short response.", { exact: true })).toHaveCount(0);
  await provider("Ollama").click();
  await provider("OpenAI Compatible").click();
  await input.fill("Fresh conversation");
  await click(page, "Send");
  await expect(page.getByText("A short response.", { exact: true })).toHaveCount(1);
  expect(calls[1]).not.toContain("Read this");
  expect(calls[1]).not.toContain("Only include when selected");
  expect(calls[1]).not.toContain("transcript.txt");
  await click(page, "Close assistant");
});

test("a delayed rewrite cannot replace newer edits", async ({ page }) => {
  let finish!: () => void;
  const reply = new Promise<void>((resolve) => { finish = resolve; });
  const calls = await simulateProvider(page, reply);
  await openConfiguredNote(page);
  await click(page, "Ask AI");
  await expect.poll(() => calls.length).toBe(1);
  await text(page).fill("Edited while waiting");
  finish();
  await expect(page.getByRole("button", { name: "Ask AI", exact: true })).toBeEnabled();
  await expect(page.getByText("AI Diff Preview", { exact: true })).toHaveCount(0);
  await expect(text(page)).toHaveValue("Edited while waiting");
  await click(page, "Ask AI");
  await expect(page.getByText("AI Diff Preview", { exact: true })).toBeVisible();
  await click(page, "Accept AI Change");
  await expect(text(page)).toHaveValue("A short response.");
});

test("no key means no provider contact", async ({ page }) => {
  let called = false;
  await page.route(/\/(?:api\/ai\/chat|chat\/completions)/, async (route) => {
    called = true;
    await route.abort();
  });
  await page.goto("/");
  await skipWelcome(page);
  await write(page, "Checklist", "My test");
  await click(page, "Ask AI");
  await expect(page.getByText(/Add your OpenAI API key/)).toBeVisible();
  await click(page, "Toggle AI Assistant");
  await page.getByRole("textbox", { name: "Message", exact: true }).fill("test");
  await click(page, "Send");
  await expect(page.getByText(/Configure your provider API key/)).toBeVisible();
  expect(called).toBe(false);
});
