import { enter, expect, fits, shot, test } from "./helpers";

test("phone: every screen fits and the marked page stays in view", async ({ page }) => {
  await enter(page, "responsable");
  await fits(page); await shot(page, "phone-home");
  await page.getByLabel("Code affiché, symptôme ou pièce").fill("E42");
  await page.getByRole("button", { name: "Chercher" }).click();
  await page.waitForURL(/answers/);
  const step = page.getByRole("button", { name: /Chauffer le roulement neuf/ });
  await step.click();
  await page.waitForTimeout(900);
  await expect(page.locator("figure")).toBeInViewport();
  await fits(page); await shot(page, "phone-answer");
  for (const p of ["/app/work", "/app/documents", "/app/notes", "/app/insights", "/app/machines/1", "/app/machines/3", "/app/documents/1", "/login"]) {
    await page.goto(p); await page.waitForLoadState("networkidle"); await page.waitForTimeout(300); await fits(page); await shot(page, `phone-${p.slice(1).replaceAll("/", "-")}`);
  }
});
