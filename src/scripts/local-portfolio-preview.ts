const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 8_000_000;
const MAX_HEADER_BYTES = 256 * 1024;
const MAX_EDGE = 512;

type Dimensions = { width: number; height: number };
function bounded(width: number, height: number): Dimensions | null {
  return width > 0 && height > 0 && width <= MAX_PIXELS / height ? { width, height } : null;
}

// Conservative preflight for still JPEG, PNG and WebP. This is not a file
// validator or an upload policy. Unknown, malformed or long headers skip preview.
export function previewDimensions(bytes: Uint8Array, type: string, fileSize: number): Dimensions | null {
  if (bytes.length > MAX_HEADER_BYTES || bytes.length > fileSize) return null;
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const has = (p: number, n: number) => p >= 0 && n >= 0 && p + n <= bytes.length;
  const tag = (p: number, value: string) => has(p, value.length) &&
    Array.from(value).every((c, i) => bytes[p+i] === c.charCodeAt(0));
  if (type === "image/png") {
    if (!has(0, 33) || ![137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v) ||
        d.getUint32(8) !== 13 || !tag(12, "IHDR")) return null;
    const size = bounded(d.getUint32(16), d.getUint32(20));
    if (!size) return null;
    // acTL must precede IDAT in APNG; only accept a bounded still-image header.
    for (let p = 33; has(p, 8);) {
      const n = d.getUint32(p);
      if (p + 12 + n > fileSize || tag(p+4, "acTL") || tag(p+4, "IHDR")) return null;
      if (tag(p+4, "IDAT")) return size;
      if (!has(p, 12+n)) return null;
      p += 12+n;
    }
    return null;
  }
  if (type === "image/jpeg") {
    if (!has(0,2) || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let size: Dimensions | null = null;
    for (let p = 2; has(p,2);) {
      if (bytes[p++] !== 0xff) return null;
      while (has(p,1) && bytes[p] === 0xff) p++;
      if (!has(p,3)) return null;
      const marker = bytes[p++];
      const n = d.getUint16(p);
      if (n < 2 || !has(p,n)) return null;
      if (marker === 0xda) return size; // start of scan, after the frame header
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        if (size || n < 8 || bytes[p+2] !== 8) return null;
        size = bounded(d.getUint16(p+5), d.getUint16(p+3));
        if (!size) return null;
      } else if ((marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4) ||
                 marker === 0xd8 || marker === 0xd9 || marker === 0 || marker === 1 ||
                 (marker >= 0xd0 && marker <= 0xd7)) {
        return null; // unsupported frame or standalone marker
      }
      p += n;
    }
    return null;
  }
  if (type === "image/webp") {
    if (!has(0,12) || !tag(0,"RIFF") || !tag(8,"WEBP") ||
        d.getUint32(4,true) + 8 !== fileSize) return null;
    let canvas: Dimensions | null = null;
    for (let p = 12; has(p,8);) {
      const n = d.getUint32(p+4,true), start = p+8, end = start+n+(n%2);
      if (end > fileSize) return null;
      if (tag(p,"VP8X")) {
        if (p !== 12 || n !== 10 || !has(start,10) || (bytes[start] & 2)) return null;
        const u24 = (i: number) => bytes[i] + (bytes[i+1]<<8) + (bytes[i+2]<<16);
        canvas = bounded(1+u24(start+4),1+u24(start+7));
        if (!canvas) return null;
      } else if (tag(p,"ANIM") || tag(p,"ANMF")) {
        return null;
      } else if (tag(p,"VP8 ") || tag(p,"VP8L")) {
        let size: Dimensions | null;
        if (tag(p,"VP8 ")) {
          if (n < 10 || !has(start,10) || (bytes[start]&1) ||
              bytes[start+3] !== 0x9d || bytes[start+4] !== 1 || bytes[start+5] !== 0x2a) return null;
          size = bounded(d.getUint16(start+6,true)&0x3fff,d.getUint16(start+8,true)&0x3fff);
        } else {
          if (n < 5 || !has(start,5) || bytes[start] !== 0x2f) return null;
          const bits = d.getUint32(start+1,true);
          if ((bits>>>29) !== 0) return null;
          size = bounded((bits&0x3fff)+1,((bits>>>14)&0x3fff)+1);
        }
        if (!size || (canvas && (canvas.width !== size.width || canvas.height !== size.height))) return null;
        return size;
      }
      if (!has(p,end-p)) return null;
      p = end;
    }
  }
  return null;
}

// Local visual aid only. Upload validation remains separate.
export function bindLocalPortfolioPreview(form: HTMLFormElement): void {
  const input = form.querySelector<HTMLInputElement>('input[type="file"]');
  const figure = form.querySelector<HTMLElement>('[data-local-preview]');
  const canvas = form.querySelector<HTMLCanvasElement>('canvas[data-local-image]');
  const status = form.querySelector<HTMLElement>('[data-local-preview-status]');
  const ctx = canvas?.getContext("2d");
  if (!input || !figure || !canvas || !ctx) return;
  let generation = 0;
  const clear = () => {
    generation++;
    figure.hidden = true;
    canvas.width = 1;
    canvas.height = 1;
    if (status) status.textContent = "";
  };
  const unavailable = () => {
    if (status) status.textContent = "Local preview unavailable. Preview limits are separate from upload limits.";
  };
  input.addEventListener("change", async () => {
    clear();
    const current = generation;
    const file = input.files?.[0];
    if (!file) return;
    if (!ACCEPTED.has(file.type) || file.size > MAX_BYTES) { unavailable(); return; }
    let bitmap: ImageBitmap | undefined;
    try {
      const header = new Uint8Array(await file.slice(0, MAX_HEADER_BYTES).arrayBuffer());
      if (current !== generation) return;
      if (!previewDimensions(header, file.type, file.size)) { unavailable(); return; }
      bitmap = await createImageBitmap(file);
      if (current !== generation) return;
      if (!bounded(bitmap.width, bitmap.height)) { unavailable(); return; }
      const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      figure.hidden = false;
    } catch {
      if (current === generation) { clear(); unavailable(); }
    } finally {
      bitmap?.close();
    }
  });
  window.addEventListener("pagehide", clear);
}
