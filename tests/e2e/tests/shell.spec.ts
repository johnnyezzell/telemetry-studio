import { expect, test } from "@playwright/test";

test("loads the dashboard and drills through Phase 07 analytics workflows", async ({
  page,
  request,
}) => {
  await page.goto("/");

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(
    page.getByLabel("Dashboard metrics").getByText("Players"),
  ).toBeVisible();
  await expect(page.getByText("Build Mix")).toBeVisible();
  await expect(page.getByText("Session Duration Trend")).toBeVisible();
  await expect(page.getByText("Seeded public sample")).toBeVisible();

  const telemetryNav = page.getByRole("navigation", {
    name: "Telemetry sections",
  });

  for (const [linkName, headingName] of [
    ["Sessions", "Sessions"],
    ["Players", "Players"],
    ["Diagnostics", "Diagnostics"],
    ["Design Insights", "Design Insights"],
    ["Dashboard", "Dashboard"],
  ]) {
    await telemetryNav
      .getByRole("link", { name: linkName, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: headingName }),
    ).toBeVisible();
  }

  await telemetryNav
    .getByRole("link", { name: "Sessions", exact: true })
    .click();
  await page.getByPlaceholder("Alias").fill("Citrine");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page).toHaveURL(/player=Citrine/);
  await expect(page.getByText("1 matches")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Citrine" })).toBeVisible();

  await page.locator("a.table-link").first().click();
  await expect(
    page.getByRole("heading", { name: "Session Detail" }),
  ).toBeVisible();
  await expect(page.getByText("sample-session-citrine-003")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Event Timeline" }),
  ).toBeVisible();
  await expect(page.getByText("Killed SporeBat")).toBeVisible();

  await page
    .locator(".category-filter-toggle")
    .filter({ hasText: "Combat" })
    .locator("input")
    .uncheck();
  await expect(page.getByText("Killed SporeBat")).toBeHidden();

  await page.getByRole("button", { name: "Inspect" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText("playerAlias")).toBeVisible();

  await page.getByRole("button", { name: "Close event drawer" }).click();
  await page
    .locator(".heading-actions")
    .getByRole("link", { name: "Sessions" })
    .click();
  await expect(page).toHaveURL(/player=Citrine/);
  await expect(page.getByRole("cell", { name: "Citrine" })).toBeVisible();

  await page.getByRole("link", { name: "Citrine" }).click();
  await expect(page).toHaveURL(/\/players\/player-citrine-/);
  await expect(
    page.getByRole("heading", { name: "Player Roster" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Session History" }),
  ).toBeVisible();
  await expect(
    page.getByText("Raw telemetry identifiers stay server-side").first(),
  ).toBeVisible();

  await page.goto("/diagnostics?area=Void%20Garden");
  await expect(
    page.getByRole("heading", { name: "Diagnostics" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Errors And Exceptions" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Long Frames" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Timeline" }).first().click();
  await expect(page).toHaveURL(
    /\/sessions\/sample-session-citrine-003.*event-36/,
  );
  await expect(
    page.getByRole("heading", { name: "Event Timeline" }),
  ).toBeVisible();

  await page.goto("/design-insights?area=Dread%20Halo");
  await expect(
    page.getByRole("heading", { name: "Design Insights" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Area Pacing Comparison").getByText("Dread Halo"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Boss Event Summaries" }),
  ).toBeVisible();

  const response = await request.get("http://127.0.0.1:5150/api/health");
  await expect(response).toBeOK();
  await expect(response.json()).resolves.toEqual({
    status: "ok",
    service: "Telemetry Studio API",
  });
});
