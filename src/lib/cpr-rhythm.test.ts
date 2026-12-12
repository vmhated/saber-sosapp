import { describe, expect, it } from "vitest";
import { addBeat, beatsPerMinute, rateStatus, scalePosition } from "./cpr-rhythm";

const tapEvery = (ms: number, times: number) =>
  Array.from({ length: times }, (_, i) => 1000 + i * ms).reduce<number[]>(addBeat, []);

describe("ritmo da RCP", () => {
  it("mede a frequência a partir dos toques", () => {
    expect(beatsPerMinute(tapEvery(600, 6))).toBe(100);
    expect(beatsPerMinute(tapEvery(500, 20))).toBe(120);
  });

  it("só mostra um valor depois de quatro toques", () => {
    expect(beatsPerMinute(tapEvery(550, 3))).toBeNull();
    expect(beatsPerMinute(tapEvery(550, 4))).toBe(109);
  });

  it("recomeça depois de uma pausa longa", () => {
    expect(addBeat(tapEvery(550, 5), 20_000)).toEqual([20_000]);
  });

  it("ignora o disparo duplo de um mesmo toque", () => {
    expect(addBeat([1000], 1050)).toEqual([1000]);
  });

  it("aceita os limites de 100 e 120", () => {
    expect([99, 100, 120, 121].map(rateStatus)).toEqual(["slow", "good", "good", "fast"]);
  });

  it("mantém o marcador dentro da escala", () => {
    expect([30, 60, 110, 160, 300].map(scalePosition)).toEqual([0, 0, 0.5, 1, 1]);
  });
});
