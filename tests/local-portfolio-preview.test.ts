import { afterEach, describe, expect, it, vi } from "vitest";
import { bindLocalPortfolioPreview } from "../src/scripts/local-portfolio-preview";

function setup() {
  let change: (() => Promise<void>) | undefined;
  let pagehide: (() => void) | undefined;
  const input = { files: [] as File[], addEventListener: (_: string, fn: () => Promise<void>) => { change = fn; } };
  const figure = { hidden: true };
  const ctx = { drawImage: vi.fn() };
  const canvas = { width: 1, height: 1, getContext: () => ctx };
  const form = { querySelector: (s: string) => s === 'input[type="file"]' ? input : s === '[data-local-preview]' ? figure : canvas };
  vi.stubGlobal("window", { addEventListener: (_: string, fn: () => void) => { pagehide = fn; } });
  const bitmap = { width: 1000, height: 500, close: vi.fn() };
  const decode = vi.fn().mockResolvedValue(bitmap);
  vi.stubGlobal("createImageBitmap", decode);
  bindLocalPortfolioPreview(form as unknown as HTMLFormElement);
  const file = (type = "image/png", size = 128) => ({ type, size } as File);
  return { input, figure, canvas, ctx, bitmap, decode, file, change: () => change!(), pagehide: () => pagehide!() };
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
  it("rejects oversized decoded images and frees bitmap", async () => {
    const t = setup(); t.bitmap.width = 4000; t.bitmap.height = 4000;
    t.input.files = [t.file()]; await t.change();
    expect(t.ctx.drawImage).not.toHaveBeenCalled(); expect(t.figure.hidden).toBe(true);
    expect(t.bitmap.close).toHaveBeenCalledOnce();
  });
  it("stale completion cannot display after selection changes or navigation", async () => {
    const t = setup(); let finish!: (v: typeof t.bitmap) => void;
    t.decode.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    t.input.files = [t.file()]; const pending = t.change(); t.pagehide();
    finish(t.bitmap); await pending;
    expect(t.figure.hidden).toBe(true); expect(t.ctx.drawImage).not.toHaveBeenCalled();
    expect(t.bitmap.close).toHaveBeenCalledOnce();
  });
  it("decoder rejection leaves preview hidden", async () => {
    const t = setup(); t.decode.mockRejectedValueOnce(new Error("decode failed"));
    t.input.files = [t.file()]; await t.change(); expect(t.figure.hidden).toBe(true);
  });
});
