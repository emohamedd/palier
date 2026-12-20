/** A real workshop opens on its own sign-in page, not on the presentation. */
export async function isDemo() {
  try {
    const r = await fetch(`${process.env.ENGINE_URL ?? "http://127.0.0.1:8100"}/api/health`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    return ((await r.json()) as { demo: boolean }).demo !== false;
  } catch { return true; }
}
