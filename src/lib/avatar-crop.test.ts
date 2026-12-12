import { describe, expect, it } from "vitest";
import { MAX_ZOOM, cropRect, initialCrop, moveCrop, zoomCrop } from "./avatar-crop";

const portrait = { width: 3000, height: 4000 };
const landscape = { width: 4000, height: 3000 };

function expectInside(crop: ReturnType<typeof initialCrop>, size: typeof portrait) {
  const { x, y, side } = cropRect(crop, size);
  expect(x).toBeGreaterThanOrEqual(0);
  expect(y).toBeGreaterThanOrEqual(0);
  expect(x + side).toBeLessThanOrEqual(size.width + 1e-6);
  expect(y + side).toBeLessThanOrEqual(size.height + 1e-6);
}

describe("recorte da foto de perfil", () => {
  it("começa com o maior quadrado possível", () => {
    expect(cropRect(initialCrop(landscape), landscape)).toEqual({ x: 500, y: 0, side: 3000 });
  });

  it("em foto vertical, começa acima do centro", () => {
    const { x, y, side } = cropRect(initialCrop(portrait), portrait);
    expect({ x, side }).toEqual({ x: 0, side: 3000 });
    expect(y).toBeCloseTo(300);
  });

  it("acompanha o dedo na mesma proporção da prévia", () => {
    const start = zoomCrop(initialCrop(landscape), landscape, 2);
    const moved = moveCrop(start, landscape, 30, -15, 300);
    expect(moved.cx).toBeCloseTo(start.cx - 150);
    expect(moved.cy).toBeCloseTo(start.cy + 75);
  });

  it("nunca deixa faixa vazia, por mais longe que arraste", () => {
    for (const zoom of [1, 1.7, MAX_ZOOM]) {
      for (const [dx, dy] of [
        [9999, 9999],
        [-9999, -9999],
        [9999, -9999],
      ]) {
        const crop = zoomCrop(initialCrop(portrait), portrait, zoom);
        expectInside(moveCrop(crop, portrait, dx, dy, 280), portrait);
      }
    }
  });

  it("ao afastar o zoom perto da borda, volta para dentro da foto", () => {
    const corner = moveCrop(zoomCrop(initialCrop(portrait), portrait, 4), portrait, 9999, 9999, 280);
    expectInside(zoomCrop(corner, portrait, 1), portrait);
  });

  it("amplia em torno do ponto tocado", () => {
    const size = landscape;
    const anchor = { x: 0.6, y: 0.45 };
    const before = zoomCrop(initialCrop(size), size, 1.5);
    const after = zoomCrop(before, size, 3, anchor);
    const pointUnder = (c: typeof before) => {
      const r = cropRect(c, size);
      return [r.x + anchor.x * r.side, r.y + anchor.y * r.side];
    };
    expect(pointUnder(after)[0]).toBeCloseTo(pointUnder(before)[0]);
    expect(pointUnder(after)[1]).toBeCloseTo(pointUnder(before)[1]);
  });

  it("limita o zoom", () => {
    expect(zoomCrop(initialCrop(portrait), portrait, 99).zoom).toBe(MAX_ZOOM);
    expect(zoomCrop(initialCrop(portrait), portrait, 0.1).zoom).toBe(1);
  });
});
