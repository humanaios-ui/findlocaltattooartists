import { afterEach, describe, expect, it, vi } from "vitest";
import { bindLocalPortfolioPreview, previewDimensions } from "../src/scripts/local-portfolio-preview";

function png(width = 1000, height = 500) {
  const bytes = new Uint8Array(45);
  const d = new DataView(bytes.buffer);
  bytes.set([137,80,78,71,13,10,26,10]);
  d.setUint32(8,13); bytes.set([73,72,68,82],12);
  d.setUint32(16,width); d.setUint32(20,height);
  bytes.set([73,68,65,84],37);
  return bytes;
}
function jpeg(width = 1000, height = 500) {
  return Uint8Array.from([255,216,255,192,0,11,8,height>>8,height&255,width>>8,width&255,1,1,17,0,255,218,0,2]);
}
function webp(width = 1000, height = 500) {
  const bytes = new Uint8Array(26); const d = new DataView(bytes.buffer);
  const tag = (i: number,s: string) => bytes.set(Array.from(s,c=>c.charCodeAt(0)),i);
  tag(0,"RIFF"); d.setUint32(4,18,true); tag(8,"WEBP"); tag(12,"VP8L");
  d.setUint32(16,5,true); bytes[20]=47;
  d.setUint32(21,(width-1)|((height-1)<<14),true);
  return bytes;
}
function setup() {
  let change: (() => Promise<void>) | undefined;
  let pagehide: (() => void) | undefined;
  const input = { files: [] as File[], addEventListener: (_: string, fn: () => Promise<void>) => { change = fn; } };
  const figure = { hidden: true };
  const status = { textContent: "" };
  const ctx = { drawImage: vi.fn() };
  const canvas = { width: 1, height: 1, getContext: () => ctx };
  const form = { querySelector: (s: string) => s === 'input[type="file"]' ? input : s === '[data-local-preview]' ? figure : s === '[data-local-preview-status]' ? status : canvas };
  vi.stubGlobal("window", { addEventListener: (_: string, fn: () => void) => { pagehide = fn; } });
  const bitmap = { width: 1000, height: 500, close: vi.fn() };
  const decode = vi.fn().mockResolvedValue(bitmap);
  vi.stubGlobal("createImageBitmap", decode);
  bindLocalPortfolioPreview(form as unknown as HTMLFormElement);
  const file = (type = "image/png", size = 128, width = 1000, height = 500) => ({ type, size, slice: () => new Blob([png(width,height)]) } as unknown as File);
  return { input, figure, status, canvas, ctx, bitmap, decode, file, change: () => change!(), pagehide: () => pagehide!() };
}
afterEach(() => vi.unstubAllGlobals());
describe("local portfolio canvas preview", () => {
  it("draws bounded local pixels and closes the bitmap", async () => {
    const t = setup(); t.input.files = [t.file()]; await t.change();
    expect(t.figure.hidden).toBe(false);
    expect(t.canvas.width).toBe(512); expect(t.canvas.height).toBe(256);
    expect(t.ctx.drawImage).toHaveBeenCalledWith(t.bitmap, 0, 0, 512, 256);
    expect(t.bitmap.close).toHaveBeenCalledOnce();
  });
  it("rejects unsupported types and oversized bytes before decoding", async () => {
    const t = setup(); t.input.files = [t.file("image/svg+xml")]; await t.change();
    t.input.files = [t.file("image/png", 11 * 1024 * 1024)]; await t.change();
    expect(t.decode).not.toHaveBeenCalled(); expect(t.figure.hidden).toBe(true);
  });
  it("rejects excessive pixels before decoder invocation and exposes preview-only status", async () => {
    const t = setup(); t.input.files = [t.file("image/png",128,4000,4000)]; await t.change();
    expect(t.decode).not.toHaveBeenCalled();
    expect(t.status.textContent).toContain("Local preview unavailable");
  });
  it("checks bounded JPEG, PNG and WebP headers", () => {
    for (const [type, bytes] of [["image/jpeg",jpeg()],["image/png",png()],["image/webp",webp()]] as const) {
      expect(previewDimensions(bytes,type,bytes.length)).toEqual({width:1000,height:500});
      expect(previewDimensions(bytes.slice(0,8),type,bytes.length)).toBeNull();
    }
    for (const [type, bytes] of [["image/jpeg",jpeg(4000,4000)],["image/png",png(4000,4000)],["image/webp",webp(4000,4000)]] as const) {
      expect(previewDimensions(bytes,type,bytes.length)).toBeNull();
    }
    const animation=png(); animation.set([97,99,84,76],37);
    expect(previewDimensions(animation,"image/png",animation.length)).toBeNull();
    expect(previewDimensions(png(),"image/jpeg",45)).toBeNull();
  });
  it("rejects oversized decoded images and frees bitmap", async () => {
    const t = setup(); t.bitmap.width = 4000; t.bitmap.height = 4000;
    t.input.files = [t.file()]; await t.change();
    expect(t.ctx.drawImage).not.toHaveBeenCalled(); expect(t.figure.hidden).toBe(true);
    expect(t.bitmap.close).toHaveBeenCalledOnce();
  });
  it("stale completion cannot display after selection changes or navigation", async () => {
    const t = setup(); let finish!: (v: typeof t.bitmap) => void;
    t.decode.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    t.input.files = [t.file()]; const pending = t.change(); await vi.waitFor(() => expect(t.decode).toHaveBeenCalledOnce()); t.pagehide();
    finish(t.bitmap); await pending;
    expect(t.figure.hidden).toBe(true); expect(t.ctx.drawImage).not.toHaveBeenCalled();
    expect(t.bitmap.close).toHaveBeenCalledOnce();
  });
  it("decoder rejection leaves preview hidden", async () => {
    const t = setup(); t.decode.mockRejectedValueOnce(new Error("decode failed"));
    t.input.files = [t.file()]; await t.change(); expect(t.figure.hidden).toBe(true);
  });
});
