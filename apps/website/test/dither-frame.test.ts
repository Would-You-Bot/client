import { assert, describe, it } from "vitest";
import { packColor, paintDitherFrame } from "../utils/dither-frame";

describe("dither frame", () => {
  it("covers every edge and leaves the middle open", () => {
    const columns = 60;
    const rows = 40;
    const color = packColor("#0d0f12");
    const pixels = new Uint32Array(columns * rows);
    paintDitherFrame({ pixels, columns, rows, depth: 10, color, time: 3 });
    const at = (x: number, y: number) => pixels[y * columns + x];
    for (let x = 0; x < columns; x++) assert.deepEqual([at(x, 0), at(x, rows - 1)], [color, color]);
    for (let y = 0; y < rows; y++) assert.deepEqual([at(0, y), at(columns - 1, y)], [color, color]);
    for (let y = 10; y < 29; y++) for (let x = 10; x < 49; x++) assert.strictEqual(at(x, y), 0);
  });

  it("packs colours in the byte order of a canvas", () => {
    assert.deepEqual([...new Uint8Array(new Uint32Array([packColor("#0598f4")]).buffer)], [5, 152, 244, 255]);
  });
});
