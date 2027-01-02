import { assert, describe, it } from "@effect/vitest";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { FONTS, type FontName, fontPath, higherLowerItems } from "@would-you/content";
import { LAYOUT, NAME_FITS } from "../src/constants/higher-lower-image.ts";
import { coverCrop } from "../src/utils/canvas/cover-crop.ts";
import { drawRound } from "../src/utils/canvas/draw-round.ts";
import { fitText } from "../src/utils/canvas/fit-text.ts";

for (const name of Object.keys(FONTS) as FontName[]) GlobalFonts.registerFromPath(fontPath(name), name);

const context = createCanvas(10, 10).getContext("2d");
const width = LAYOUT.columnWidth - LAYOUT.textPadding * 2;
const fit = (name: string) => fitText(context, name, { fits: NAME_FITS, font: "Poppins-Bold", width });

describe("higher or lower pictures", () => {
  it("shows every name completely and inside its column", () => {
    for (const { keyword } of higherLowerItems) {
      const { lines, size } = fit(keyword);
      assert.strictEqual(lines.join(" "), keyword.trim().split(/\s+/).join(" "));
      assert.isAtLeast(size, 40, keyword);
      context.font = `${size}px Poppins-Bold`;
      for (const line of lines) assert.isAtMost(context.measureText(line).width, width, keyword);
    }
  });

  it("crops photos without stretching them", () => {
    for (const source of [
      { width: 810, height: 1440 },
      { width: 900, height: 329 },
      { width: 800, height: 600 },
    ]) {
      const crop = coverCrop(source, { width: 594, height: 450 }, 0.2);
      assert.approximately(crop.width / crop.height, 594 / 450, 0.001);
      assert.isAtLeast(crop.x, -0.001);
      assert.isAtLeast(crop.y, -0.001);
      assert.isAtMost(crop.x + crop.width, source.width + 0.001);
      assert.isAtMost(crop.y + crop.height, source.height + 0.001);
    }
  });

  it("draws both sides with the same layout", async () => {
    const item = higherLowerItems[0];
    assert.isDefined(item);
    const photo = createCanvas(800, 600) as unknown as Parameters<typeof drawRound>[0]["current"];
    const picture = { previous: item, current: item, score: 3, revealed: true };
    const canvas = drawRound({ previous: photo, current: photo }, picture);
    const side = (left: number) =>
      canvas
        .getContext("2d")
        .getImageData(left, LAYOUT.photoHeight, LAYOUT.columnWidth, LAYOUT.height - LAYOUT.photoHeight).data;
    assert.deepStrictEqual(side(0), side(LAYOUT.columnWidth + LAYOUT.gap));
  });
});
