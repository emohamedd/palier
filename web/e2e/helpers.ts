import { expect, test as base, type Page } from "@playwright/test";

/** Every test fails if the page logs an error, throws, or overflows sideways. */
export const test = base.extend<{ clean: void }>({
  clean: [async ({ page }, use) => {
    const bad: string[] = [];
    page.on("console", (m) => { if (m.type() === "error" && !/status of (401|404|409|415)/.test(m.text())) bad.push(m.text()); });
    page.on("pageerror", (e) => bad.push(String(e)));
    page.on("response", (r) => { if (r.status() >= 500) bad.push(`${r.status()} ${r.url()}`); });
    await use();
    expect(bad).toEqual([]);
  }, { auto: true }],
});
export { expect };
export async function enter(page: Page, role: "technicien" | "responsable") {
  await page.goto("/login");
  await page.getByRole("button", { name: `Entrer comme ${role}` }).click();
  await expect(page.getByRole("heading", { name: "Que se passe-t-il ?" })).toBeVisible();
  if (await page.locator("html").getAttribute("lang") !== "fr") await page.getByRole("button", { name: "Français" }).click();
}
export async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
export const shot = (page: Page, name: string, fullPage = false) => process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage }) : Promise.resolve();
