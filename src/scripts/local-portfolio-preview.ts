const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 8_000_000;
const MAX_EDGE = 512;

// Local visual aid only. Upload validation remains separate.
export function bindLocalPortfolioPreview(form: HTMLFormElement): void {
  const input = form.querySelector<HTMLInputElement>('input[type="file"]');
  const figure = form.querySelector<HTMLElement>('[data-local-preview]');
  const canvas = form.querySelector<HTMLCanvasElement>('canvas[data-local-image]');
  const ctx = canvas?.getContext("2d");
  if (!input || !figure || !canvas || !ctx) return;
  let generation = 0;
  const clear = () => {
    generation++;
    figure.hidden = true;
    canvas.width = 1;
    canvas.height = 1;
  };
  input.addEventListener("change", async () => {
    clear();
    const current = generation;
    const file = input.files?.[0];
    if (!file || !ACCEPTED.has(file.type) || file.size > MAX_BYTES) return;
    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await createImageBitmap(file);
      if (current !== generation || !bitmap.width || !bitmap.height ||
          bitmap.width * bitmap.height > MAX_PIXELS) return;
      const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      figure.hidden = false;
    } catch {
      if (current === generation) clear();
    } finally {
      bitmap?.close();
    }
  });
  window.addEventListener("pagehide", clear);
}
