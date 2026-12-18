import { test, expect } from "@playwright/test";
import { loginAsAllocationsUser } from "../../../utils/login_as";
import { createClient } from "../../../fixtures/client/create_client";
import { createOrderForClient } from "../../../fixtures/order/create_order";

test.describe("Create letter", () => {
  test(
    "creates, edits, previews, and publishes a draft",
    { tag: "@supervision, @supervision-regression, @letter" },
    async ({ page, context }) => {
      test.setTimeout(120_000)

      await loginAsAllocationsUser(page, context);
      const client = await createClient(page);
      const order = await createOrderForClient(page, client.id);
      await page.goto(
        `/supervision/#/clients/${client.id}/orders/${order.id}/drafts/create/template`,
      );

      await expect(
        page.getByRole("heading", { name: "Select a template" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "blank: Blank template" }).click();

      await expect(
        page.getByRole("heading", { name: "Select recipient/s" }),
      ).toBeVisible();
      await page
        .locator("#draft-select-recipients")
        .getByText(`${client.firstname} ${client.surname}`)
        .click();
      await page.locator("#create-letter-button").click();

      await expect(
        page.getByRole("button", { name: "Preview & publish" }),
      ).toBeVisible();
      await page.waitForLoadState("networkidle");
      await expect(
        page.getByRole("heading", { name: "Edit document..." }),
      ).toBeVisible();
      const editorFrame = page.locator('iframe[title="Rich Text Area"]');
      const editor = editorFrame
        .contentFrame()
        .getByLabel("Rich Text Area. Press ALT-0");

      // The editor can occasionally fail to sync its content, so the save is rejected as empty
      await expect(async () => {
        const errorDialog = page.getByRole("dialog");
        if (await errorDialog.isVisible()) {
          await errorDialog.getByRole("button", { name: "Close" }).click();
        }
        await editor.clear();
        await editor.fill("My test letter content");
        // Blur the editor so it syncs its content to the form before saving
        await editor.blur();
        await expect(
          editorFrame.contentFrame().getByText("My test letter content"),
        ).toBeVisible({ timeout: 5_000 });
        await page
          .getByRole("button", { name: "Save draft", exact: true })
          .click();
        await expect(page.getByText("Draft saved successfully")).toBeVisible({
          timeout: 5_000,
        });
      }).toPass({ timeout: 60_000 });
      await page.getByRole("button", { name: "Close" }).click();
      await page.getByRole("button", { name: "Preview & publish" }).click();
      await page.waitForLoadState("networkidle");

      await expect(
        page
          .getByRole("dialog")
          .locator("iframe")
          .contentFrame()
          .getByText("My test letter content"),
      ).toBeVisible({ timeout: 30_000 });
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      await expect(
        page.getByText("The draft has been successfully published"),
      ).toBeVisible();
      await page.getByRole("button", { name: "Close" }).click();
    },
  );
});
