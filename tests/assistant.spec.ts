import { expect, test, type Page } from "@playwright/test";

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

test("assistant stays idle until asked and sends only requested note context", async ({ page }) => {
  const calls: string[] = [];
  await page.route("https://provider.test/v1/**", async (route) => {
    const req = route.request();
    calls.push(req.postData() ?? "");
    if (req.url().endsWith("/models")) {
      await route.fulfill({ json: { data: [{ id: "local-example" }] } });
    } else {
      const deltas = ["A short ", "response."].map((content) =>
        "data: " + JSON.stringify({ choices: [{ delta: { content } }] }) + "\n\n");
      await route.fulfill({ contentType: "text/event-stream", body: deltas.join("") + "data: [DONE]" });
    }
  });
  await page.goto("/");
  await click(page, "Write your first note");
  await page.getByLabel("Note title", { exact: true }).fill("Notes");
  await page.getByLabel("Note text", { exact: true }).fill("Only include when selected");
  await click(page, "Settings");
  await page.getByRole("combobox", { name: "Provider", exact: true }).selectOption("openai-compatible");
  await page.getByLabel("Provider URL").fill("https://provider.test/v1");
  await page.getByRole("combobox", { name: "Model", exact: true }).fill("local-example");
  expect(calls).toHaveLength(0);
  await click(page, "Test and load models");
  await expect(page.getByRole("dialog").getByRole("status")).toContainText("Connected");
  await click(page, "Close settings");
  await page.reload();
  await expect(page.getByLabel("Note text", { exact: true })).toHaveValue("Only include when selected");
  await click(page, "Writing assistant");
  const input = page.getByRole("textbox", { name: "Message", exact: true });
  await input.fill("Help");
  expect(calls).toHaveLength(1);
  await click(page, "Send message");
  await expect(page.getByText("A short response.", { exact: true })).toBeVisible();
  expect(calls[1]).not.toContain("Only include when selected");
  await page.getByRole("checkbox", { name: "Include Notes" }).check();
  await input.fill("Read this");
  await page.locator(".composer input[type=file]").setInputFiles({
    name: "transcript.txt", mimeType: "text/plain", buffer: Buffer.from("The meeting was postponed."),
  });
  await click(page, "Send message");
  await expect(page.getByText("A short response.", { exact: true })).toHaveCount(2);
  expect(calls[2]).toContain("Only include when selected");
  expect(calls[2]).toContain("The meeting was postponed.");
  const provider = page.getByRole("combobox", { name: "Provider", exact: true });
  await provider.selectOption("ollama");
  await expect(page.getByText("A short response.", { exact: true })).toHaveCount(0);
  await provider.selectOption("openai-compatible");
  await input.fill("Fresh conversation");
  await click(page, "Send message");
  await expect(page.getByText("A short response.", { exact: true })).toHaveCount(1);
  expect(calls[3]).not.toContain("Read this");
  expect(calls[3]).not.toContain("Only include when selected");
  expect(calls[3]).not.toContain("transcript.txt");
  await click(page, "Close assistant");
  await click(page, "Rewrite with assistant");
  await expect(page.getByRole("dialog", { name: "Review rewrite" })).toBeVisible();
  await click(page, "Apply rewrite");
  await expect(page.getByLabel("Note text", { exact: true })).toHaveValue("A short response.");
  expect((await page.pageErrors()).map((e) => e.message)).toEqual([]);
});

test("no key means no provider contact", async ({ page }) => {
  let called = false;
  await page.route(/\/(?:api\/ai\/chat|chat\/completions)/, async (route) => {
    called = true;
    await route.abort();
  });
  await page.goto("/");
  await click(page, "Checklist");
  await click(page, "Rewrite with assistant");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("API key");
  await click(page, "Writing assistant");
  await page.getByRole("textbox", { name: "Message", exact: true }).fill("test");
  await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled();
  expect(called).toBe(false);
});
