import { createCanvas, GlobalFonts, type Image, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { FONTS, type FontName, fontPath } from "@would-you/content";
import type { HigherLowerItem } from "@would-you/domain";
import { Cache, Context, Effect, Layer } from "effect";
import { HIGHER_LOWER_IMAGE_URL } from "../constants/links.ts";
import { ServiceError } from "../errors/service-error.ts";

const WIDTH = 1424;
const HEIGHT = 512;
const HALF = WIDTH / 2;
const MAX_KEYWORD_LENGTH = 17;

interface Label {
  readonly content: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly font: FontName;
  readonly color: string;
}

const numberFormat = new Intl.NumberFormat("en-US");

const drawLabel = (context: SKRSContext2D, { color, content, font, size, x, y }: Label) => {
  context.fillStyle = color;
  context.font = `${size}px ${font}`;
  context.fillText(content, x, y);
};

const prepare = () => {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const context = canvas.getContext("2d");
  context.textAlign = "center";
  return { canvas, context };
};

const drawRound = (
  previousImage: Image,
  currentImage: Image,
  previous: HigherLowerItem,
  current: HigherLowerItem,
  score: number,
) => {
  const { canvas, context } = prepare();
  context.drawImage(previousImage, 0, 0, HALF, HEIGHT);
  context.drawImage(currentImage, HALF, 0, HALF, HEIGHT);

  context.globalAlpha = 0.5;
  context.fillStyle = "#000000";
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.globalAlpha = 0.9;
  context.shadowBlur = 10;
  context.shadowColor = "#000000";
  context.shadowOffsetX = 2;
  context.shadowOffsetY = 1;
  context.beginPath();
  context.arc(HALF, HEIGHT / 2, 55, 0, Math.PI * 2, true);
  context.fillStyle = "#0F0F0F";
  context.fill();
  context.closePath();

  context.shadowBlur = 0;
  context.globalAlpha = 1;
  context.textBaseline = "middle";
  const left = HALF / 2;
  const right = HALF + left;
  const labels: ReadonlyArray<Label> = [
    { content: "VS", x: HALF, y: 258, size: 40, font: "Poppins-Bold", color: "#ffffff" },
    { content: `"${previous.keyword}"`, x: left, y: 170, size: 50, font: "Poppins-Bold", color: "#ffffff" },
    { content: "has", x: left, y: 220, size: 30, font: "Poppins-Medium", color: "#ECECEC" },
    {
      content: numberFormat.format(previous.value),
      x: left,
      y: 285,
      size: 80,
      font: "Poppins-Black",
      color: "#FCFF5B",
    },
    {
      content: "average monthly searches",
      x: left,
      y: 350,
      size: 30,
      font: "Poppins-Medium",
      color: "#ECECEC",
    },
    {
      content: `"${current.keyword.slice(0, MAX_KEYWORD_LENGTH)}"`,
      x: right,
      y: 258,
      size: 50,
      font: "Poppins-Bold",
      color: "#ffffff",
    },
    { content: `Score: ${score}`, x: HALF, y: 50, size: 31, font: "Poppins-SemiBold", color: "#ffffff" },
  ];
  for (const label of labels) drawLabel(context, label);
  return canvas;
};

const drawLoss = (background: Image, score: number) => {
  const { canvas, context } = prepare();
  context.drawImage(background, 0, 0, WIDTH, HEIGHT);
  drawLabel(context, {
    content: `Score: ${score}`,
    x: HALF,
    y: 280,
    size: 50,
    font: "Poppins-SemiBold",
    color: "#ffffff",
  });
  return canvas;
};

export class HigherLowerImages extends Context.Service<
  HigherLowerImages,
  {
    readonly round: (
      previous: HigherLowerItem,
      current: HigherLowerItem,
      score: number,
    ) => Effect.Effect<Buffer, ServiceError>;
    readonly loss: (score: number) => Effect.Effect<Buffer, ServiceError>;
  }
>()("@would-you/interactions/services/HigherLowerImages") {
  static readonly layer = Layer.effect(
    HigherLowerImages,
    Effect.gen(function* () {
      for (const name of Object.keys(FONTS) as FontName[]) GlobalFonts.registerFromPath(fontPath(name), name);

      const attempt = <A>(run: () => Promise<A>) =>
        Effect.tryPromise({
          try: run,
          catch: (cause) => new ServiceError({ service: "HigherLowerImages", cause }),
        });

      const images = yield* Cache.make({
        capacity: 200,
        timeToLive: "1 hour",
        lookup: (name: string) =>
          attempt(() => loadImage(`${HIGHER_LOWER_IMAGE_URL}/${name}.png`)).pipe(
            Effect.timeout("10 seconds"),
          ),
      });
      const load = (name: string) =>
        Cache.get(images, name).pipe(
          Effect.catch(() => Cache.get(images, "error")),
          Effect.mapError((cause) => new ServiceError({ service: "HigherLowerImages", cause })),
        );

      return HigherLowerImages.of({
        round: Effect.fn("HigherLowerImages.round")(function* (previous, current, score) {
          const [previousImage, currentImage] = yield* Effect.all([load(previous.id), load(current.id)], {
            concurrency: 2,
          });
          return yield* attempt(() =>
            drawRound(previousImage, currentImage, previous, current, score).encode("png"),
          );
        }),
        loss: Effect.fn("HigherLowerImages.loss")(function* (score) {
          const background = yield* load("lose");
          return yield* attempt(() => drawLoss(background, score).encode("png"));
        }),
      });
    }),
  );
}
