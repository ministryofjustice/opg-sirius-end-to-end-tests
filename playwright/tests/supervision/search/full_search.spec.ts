import { expect, test } from "@playwright/test";
import { createClient } from "../../../fixtures/client/create_client";
import { createDeputyAndAssignToExistingOrder } from "../../../fixtures/deputy/create_deputy_and_assign_to_existing_order";
import { createOrderForClient } from "../../../fixtures/order/create_order";
import { loginAsCaseManager } from "../../../utils/login_as";
import { waitForSearchService } from "../../../utils/wait_for_search_service";

test.describe(
  "Full search",
  { tag: "@supervision, @search, @supervision-core" },
  () => {
    test("finds the order by court reference and can filter full search results by client and deputy", async ({
      page,
      context,
    }) => {
      await loginAsCaseManager(page, context);
      const client = await createClient(page);
      const order = await createOrderForClient(page, client.id);
      await createDeputyAndAssignToExistingOrder(page, order.id);

      await waitForSearchService(page, order.caseRecNumber, ["Client"]);

      await page.goto("/supervision/#/dashboard");
      await page.locator(".search-bar__input").fill(order.caseRecNumber);

      const showAll = page.getByRole("link", { name: /Show All/ });
      await expect(showAll).toBeVisible();
      await showAll.click();

      await expect(page.getByText("Client (1)", { exact: true })).toBeVisible();
      await expect(page.getByText("Deputy (1)", { exact: true })).toBeVisible();
      await expect(page.getByText("Donor (0)", { exact: true })).toBeVisible();

      const clientFilter = page.getByRole("checkbox", { name: "Client (1)" });
      await clientFilter.check();
      await expect(page.getByText("[Client]", { exact: true })).toBeVisible();

      await clientFilter.uncheck();
      await waitForSearchService(page, order.caseRecNumber, ["Deputy"]);

      await page.getByRole("checkbox", { name: "Deputy (1)" }).check();
      await expect(page.getByText("[Deputy]", { exact: true })).toBeVisible();
    });
  },
);
