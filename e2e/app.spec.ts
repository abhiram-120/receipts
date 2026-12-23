import { expect, test } from "@playwright/test";

test("shows three proven tickets, and the shared link shows the same ones", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Halden Lamps/ }).click();
  await expect(page.getByRole("heading", { name: "3 proven, 0 blocked" })).toBeVisible();
  await expect(page.getByText('<button type="submit" class="btn">Continue</button>')).toBeVisible();
  await page.getByRole("link", { name: "Link to this report" }).click();
  await expect(page).toHaveURL(/\/r\//);
  await expect(page.getByRole("heading", { name: "3 proven, 0 blocked" })).toBeVisible();
});

test("blocks the fake tickets and says why", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Halden Lamps/ }).click();
  await expect(page.getByRole("heading", { name: "1 proven, 4 blocked" })).toBeVisible();
  await expect(page.getByText("The number 23 doesn't come from the page.")).toBeVisible();
});

test("explains a private address, and a clean page", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Store page").fill("http://169.254.169.254/latest");
  await page.getByRole("button", { name: "Scan page" }).click();
  await expect(page.getByText("isn't on the public internet")).toBeVisible();
  await page.getByRole("button", { name: /Plainfold/ }).click();
  await expect(page.getByRole("heading", { name: "Nothing to report" })).toBeVisible();
});

test("fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: /Halden Lamps/ }).click();
  await expect(page.getByText("3 proven")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
