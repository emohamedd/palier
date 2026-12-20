import path from "node:path";
import { enter, expect, fits, shot, test } from "./helpers";

test("technician: photo of the panel, answer, lockout, repair, report, note, and manager review", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await enter(page, "technicien");
  await expect(page.getByRole("link", { name: "Suivi" })).toHaveCount(0);
  await page.getByLabel("Machine", { exact: true }).selectOption({ label: "Convoyeur ligne 3 (CB-400)" });
  await shot(page, "app-home", true);
  await page.setInputFiles('input[type="file"]', path.join(import.meta.dirname, "../public/img/panel.webp"));
  await expect(page.getByText("Code lu sur la photo : E42.")).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: "Chercher" }).click();
  await page.waitForURL(/answers/);
  await expect(page.getByRole("heading", { name: "Température du palier trop élevée" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vu dans votre atelier" })).toBeVisible();
  await page.getByRole("button", { name: /Serrer|serrer les deux vis M12/ }).click();
  await page.waitForTimeout(900);
  await shot(page, "app-answer");
  await page.getByRole("button", { name: "Bonne réponse" }).click();
  await expect(page.getByText("Merci, c'est noté.")).toBeVisible();
  await page.getByRole("button", { name: "Créer l'intervention" }).click();
  await page.getByText("Urgente").click();
  await page.getByRole("dialog").getByRole("button", { name: "Créer l'intervention" }).click();
  await page.waitForURL(/work\/\d+/);
  const order = page.url();
  await expect(page.getByText("Consignez la machine pour ouvrir la réparation")).toBeVisible();
  const boxes = page.getByRole("checkbox", { name: /Étape faite/ });
  await expect(boxes).toHaveCount(15);
  await expect(boxes.nth(5)).toBeDisabled();
  // The server refuses too, not only the screen.
  const id = order.split("/").pop();
  const full = await (await page.request.get(`/api/work-orders/${id}`)).json();
  expect((await page.request.post(`/api/work-orders/${id}/steps/${full.steps[7].id}`, { data: { done: true } })).status()).toBe(409);
  for (let i = 0; i < 5; i++) { await boxes.nth(i).click(); await expect(boxes.nth(i)).toBeChecked(); }
  await expect(page.getByText("Machine consignée")).toBeVisible();
  await shot(page, "app-lockout", true);
  for (let i = 5; i < 15; i++) {
    await boxes.nth(i).click(); await expect(boxes.nth(i)).toBeChecked();
    if (i === 9) { await page.getByRole("button", { name: "Ajouter une remarque" }).click(); await page.getByRole("textbox", { name: "Ajouter une remarque" }).fill("Diamètre relevé 34,99 mm"); await page.getByRole("button", { name: "Enregistrer" }).click(); await expect(page.getByText("Diamètre relevé 34,99 mm")).toBeVisible(); }
  }
  const trick = `Essai ${Date.now()} : nettoyer le logement avant montage.`;
  await page.getByLabel("Ce qui a été fait").fill(trick);
  await page.getByLabel("Pièces utilisées").fill("OS-40142");
  await page.getByText("Proposer comme note d'atelier").click();
  await page.getByRole("button", { name: "Clôturer l'intervention" }).click();
  await expect(page.getByRole("heading", { name: "Intervention terminée" })).toBeVisible();
  await page.waitForTimeout(700);
  await shot(page, "app-closed");
  await fits(page);

  const boss = await (await browser.newContext()).newPage();
  await enter(boss, "responsable");
  await boss.getByRole("link", { name: "Notes d'atelier" }).click();
  const card = boss.locator("article", { hasText: trick });
  await expect(card.getByText("À relire")).toBeVisible();
  await card.getByRole("button", { name: "Valider" }).click();
  await expect(card.getByText("Validée")).toBeVisible();
  await boss.waitForTimeout(400);
  await shot(boss, "app-notes", true);
  await boss.context().close();
});

test("question without an answer is escalated and reaches the manager", async ({ page }) => {
  await enter(page, "responsable");
  const q = `garantie du robot de peinture ${Date.now() % 100000}`;
  await page.getByLabel("Code affiché, symptôme ou pièce").fill(q);
  await page.getByRole("button", { name: "Chercher" }).click();
  await expect(page.getByRole("heading", { name: "La notice ne répond pas à cette question" })).toBeVisible();
  await shot(page, "app-none");
  await page.getByRole("button", { name: "Envoyer au responsable" }).click();
  await expect(page.getByText("Envoyée au responsable")).toBeVisible();
  await page.getByRole("link", { name: "Suivi" }).click();
  await expect(page.getByRole("link", { name: new RegExp(q) })).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, "app-insights", true);
  await fits(page);
});
