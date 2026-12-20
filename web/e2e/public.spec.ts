import { expect, fits, shot, test } from "./helpers";

test("public page answers from the manual, refuses off-topic questions and shows its mistakes", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("E42 s'affiche.");
  const demo = page.locator("#demo");
  await expect(demo.getByRole("heading", { name: "Température du palier trop élevée" })).toBeVisible();
  await expect(demo.getByText("serrer les deux vis M12 au couple de 45 Nm")).toBeVisible();
  await fits(page);
  await demo.getByRole("button", { name: "mot de passe wifi" }).click();
  await expect(demo.getByRole("heading", { name: "Aucune réponse inventée" })).toBeVisible();
  await demo.getByRole("radio", { name: /CV-30/ }).click();
  await expect(demo.getByText("Pression différentielle du filtre à huile")).toBeVisible();
  await demo.getByRole("button", { name: "E42" }).click();
  await expect(demo.getByText("Ce code n'est pas dans la notice")).toBeVisible();
  await expect(demo.getByRole("button", { name: "A22" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /bonnes réponses sur 50/ })).toBeVisible();
  await fits(page);
  await shot(page, `public-${info.project.name}`);
});
test("english page", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("It says E42.");
  await expect(page.locator("#demo").getByRole("heading", { name: "Bearing temperature too high" })).toBeVisible();
  await expect(page.locator("#demo").getByText("Page 3 of 6")).toBeVisible();
  await page.getByLabel("Type a code or a symptom").fill("the belt slips");
  await page.locator("header").getByRole("button", { name: "Search" }).click();
  await expect(page.locator("#demo").getByRole("heading", { name: "Adjust the belt tension" }).or(page.locator("#demo").getByRole("heading", { name: "Belt speed too low" })).first()).toBeVisible();
  await fits(page);
});
test("unknown page", async ({ page }) => {
  await page.goto("/nowhere");
  await expect(page.getByRole("heading", { name: "Cette page n'existe pas" })).toBeVisible();
});
