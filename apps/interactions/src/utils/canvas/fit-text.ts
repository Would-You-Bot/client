import type { SKRSContext2D } from "@napi-rs/canvas";
import type { FontName } from "@would-you/content";

interface LineFit {
  readonly lines: number;
  readonly largest: number;
  readonly smallest: number;
}

export interface FittedText {
  readonly size: number;
  readonly lines: ReadonlyArray<string>;
}

const SIZE_STEP = 2;

const lineBreaks = (words: ReadonlyArray<string>, lines: number): ReadonlyArray<ReadonlyArray<string>> =>
  lines === 1 || words.length === 1
    ? [[words.join(" ")]]
    : words
        .slice(1)
        .flatMap((_, index) =>
          lineBreaks(words.slice(index + 1), lines - 1).map((rest) => [
            words.slice(0, index + 1).join(" "),
            ...rest,
          ]),
        );

export const fitText = (
  context: SKRSContext2D,
  content: string,
  { fits, font, width }: { fits: ReadonlyArray<LineFit>; font: FontName; width: number },
): FittedText => {
  const words = content.trim().split(/\s+/);
  const measure = (lines: ReadonlyArray<string>, size: number) => {
    context.font = `${size}px ${font}`;
    return Math.max(...lines.map((line) => context.measureText(line).width));
  };

  let narrowest: FittedText = { size: fits.at(-1)?.smallest ?? 0, lines: [content] };
  for (const { largest, lines, smallest } of fits) {
    const candidates = lineBreaks(words, lines).map((lines) => ({ lines, width: measure(lines, largest) }));
    const best = candidates.reduce((a, b) => (b.width < a.width ? b : a));
    narrowest = { size: smallest, lines: best.lines };
    for (let size = largest; size >= smallest; size -= SIZE_STEP) {
      if (measure(best.lines, size) <= width) return { size, lines: best.lines };
    }
  }
  return narrowest;
};
