import { enter, expect, fits, shot, test } from "./helpers";

test("machine page: state, 3D parts, plate and scan", async ({ page }) => {
  await enter(page, "responsable");
  await page.getByRole("link", { name: /^Convoyeur expédition CB-400/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Convoyeur expédition" })).toBeVisible();
  await page.getByRole("button", { name: "À surveiller" }).click();
  await expect(page.getByRole("button", { name: "À surveiller" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "En marche" }).click();
  await page.getByRole("button", { name: "Éclater" }).click();
  await page.getByRole("button", { name: "5 Roulement" }).click();
  await expect(page.getByText("OS-40142")).toBeVisible();
  await page.waitForTimeout(1800);
  await shot(page, "app-machine", true);
  await page.getByRole("button", { name: "Plaque à scanner" }).click();
  await expect(page.getByRole("img", { name: "QR Convoyeur expédition" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Chercher dans la notice" }).click();
  await page.waitForURL(/answers/);
  await expect(page.getByRole("heading", { name: "Remplacer le palier côté entraînement" }).first()).toBeVisible();
  await page.goto("/m/demo-cv30");
  await expect(page.getByRole("heading", { level: 1, name: "Compresseur principal" })).toBeVisible();
  await fits(page);
});

test("manuals: upload a new revision, it replaces the old one, read and delete it", async ({ page }) => {
  await enter(page, "responsable");
  const model = `T-${Date.now() % 1e6}`;
  const docs = await (await page.request.get("/api/documents")).json();
  const src = docs.find((d: { model: string; lang: string }) => d.model === "BP-20" && d.lang === "fr");
  const pdf = await (await page.request.get(`/api/documents/${src.id}/file`)).body();
  await page.getByRole("navigation").first().getByRole("link", { name: "Notices", exact: true }).click();
  for (const rev of ["A", "B"]) {
    await page.getByRole("button", { name: "Ajouter une notice" }).click();
    const d = page.getByRole("dialog");
    await d.locator('input[type="file"]').setInputFiles({ name: `test-${rev}.pdf`, mimeType: "application/pdf", buffer: Buffer.concat([pdf, Buffer.from(`\n%${model}${rev}\n`)]) });
    await d.getByLabel("Modèle").fill(model); await d.getByLabel("Titre").fill("Notice d'essai"); await d.getByLabel("Révision").fill(rev);
    await d.getByRole("button", { name: "Ajouter une notice" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("region", { name: model }).getByText(`révision ${rev}. 4 pages`)).toBeVisible({ timeout: 30_000 });
  }
  const box = page.getByRole("region", { name: model });
  await expect(box.getByText("Remplacée")).toHaveCount(1);
  await box.getByRole("link", { name: /révision B/ }).click();
  await page.getByRole("button", { name: /4.2 Retendre la chaîne/ }).click();
  await expect(page.getByText("Page 3 sur 4").or(page.getByText("Page 4 sur 4"))).toBeVisible();
  await shot(page, "app-document");
  await page.getByRole("navigation").first().getByRole("link", { name: "Notices", exact: true }).click();
  for (let i = 2; i > 0; i--) { await box.getByRole("button", { name: /Supprimer/ }).first().click(); await page.getByRole("dialog").getByRole("button", { name: "Supprimer", exact: true }).click(); await expect(box.getByRole("listitem")).toHaveCount(i - 1); }
  await page.getByRole("button", { name: "Ajouter une notice" }).click();
  const d = page.getByRole("dialog");
  await d.locator('input[type="file"]').setInputFiles({ name: "fake.pdf", mimeType: "application/pdf", buffer: Buffer.from("hello") });
  await d.getByLabel("Modèle").fill(model); await d.getByLabel("Titre").fill("Faux PDF");
  await d.getByRole("button", { name: "Ajouter une notice" }).click();
  await expect(d.getByText("Ce fichier n'est pas un PDF.")).toBeVisible();
});

test("sign-in with a wrong password, language switch and sign-out", async ({ page }) => {
  await page.goto("/app/work");
  await page.waitForURL(/login\?next=/);
  await page.getByText("Se connecter, adresse e-mail").click();
  await page.getByLabel("Adresse e-mail").fill(`inconnu${Date.now()}@demo.palier`); await page.getByLabel("Mot de passe").fill("faux");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Adresse ou mot de passe incorrect.")).toBeVisible();
  await shot(page, "app-login");
  await page.getByLabel("Adresse e-mail").fill("atelier@demo.palier"); await page.getByLabel("Mot de passe").fill("atelier-demo");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL(/app\/work/);
  await expect(page.getByRole("heading", { name: "Interventions" })).toBeVisible();
  await shot(page, "app-work");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { name: "Work orders" })).toBeVisible();
  await page.getByRole("button", { name: "Français" }).click();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await page.waitForURL(/login/);
  expect((await page.request.get("/api/me")).status()).toBe(401);
});
