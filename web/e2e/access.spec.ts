import AxeBuilder from "@axe-core/playwright";
import { enter, expect, test } from "./helpers";

for (const p of ["/", "/en", "/login"]) test(`accessibility ${p}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(p); await page.waitForLoadState("networkidle"); await page.waitForTimeout(600);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.html.slice(0, 160)).join(" | ")}`)).toEqual([]);
});
test("accessibility of every app screen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enter(page, "responsable");
  const q = await (await page.request.post("/api/ask", { data: { machine_id: 1, text: "E42", lang: "fr" } })).json();
  const w = await (await page.request.post("/api/work-orders", { data: { machine_id: 1, question_id: q.id, title: "Essai d'accessibilité", priority: 3, assignee_id: null } })).json();
  const found: string[] = [];
  for (const p of ["/app", `/app/answers/${q.id}`, `/app/work/${w.id}`, "/app/work", "/app/documents", "/app/documents/1", "/app/notes", "/app/insights", "/app/machines/1"]) {
    await page.goto(p); await page.waitForLoadState("networkidle"); await page.waitForTimeout(500);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    for (const v of r.violations) found.push(`${p} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 160)).join(" | ")}`);
  }
  expect(found).toEqual([]);
});
