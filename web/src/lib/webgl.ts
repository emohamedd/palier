/** False where 3D cannot run, so a still picture is shown instead. */
export function canRun3D() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") ?? c.getContext("webgl")); } catch { return false; }
}
