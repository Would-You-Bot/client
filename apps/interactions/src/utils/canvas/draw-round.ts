import { type Canvas, createCanvas, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import type { FontName } from "@would-you/content";
import { IMAGE_COLORS, LAYOUT, NAME_FITS, PORTRAIT_FOCUS } from "../../constants/higher-lower-image.ts";
import type { HigherLowerPicture } from "../../types/higher-lower.ts";
import { coverCrop } from "./cover-crop.ts";
import { fitText } from "./fit-text.ts";

interface Side {
  readonly photo: Image;
  readonly name: string;
  readonly value: string;
  readonly caption: string;
}

interface Label {
  readonly content: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly font: FontName;
  readonly color?: string;
}

const LINE_HEIGHT = 1.12;
const numberFormat = new Intl.NumberFormat("en-US");

const drawLabel = (
  context: SKRSContext2D,
  { color = IMAGE_COLORS.text, content, font, size, x, y }: Label,
) => {
  context.fillStyle = color;
  context.font = `${size}px ${font}`;
  context.fillText(content, x, y);
};

const drawSide = (context: SKRSContext2D, left: number, { caption, name, photo, value }: Side) => {
  const { captionCenter, columnWidth, height, nameCenter, photoHeight, textPadding, valueCenter } = LAYOUT;
  const center = left + columnWidth / 2;
  const textWidth = columnWidth - textPadding * 2;
  const crop = coverCrop(photo, { width: columnWidth, height: photoHeight }, PORTRAIT_FOCUS);

  context.fillStyle = IMAGE_COLORS.panel;
  context.fillRect(left, 0, columnWidth, height);
  context.drawImage(photo, crop.x, crop.y, crop.width, crop.height, left, 0, columnWidth, photoHeight);
  context.fillStyle = IMAGE_COLORS.photoShade;
  context.fillRect(left, 0, columnWidth, photoHeight);

  const title = fitText(context, name, { fits: NAME_FITS, font: "Poppins-Bold", width: textWidth });
  const lineHeight = title.size * LINE_HEIGHT;
  const firstLine = nameCenter - ((title.lines.length - 1) * lineHeight) / 2;
  for (const [index, content] of title.lines.entries()) {
    const y = firstLine + index * lineHeight;
    drawLabel(context, { content, x: center, y, size: title.size, font: "Poppins-Bold" });
  }

  const amount = fitText(context, value, {
    fits: [{ lines: 1, largest: 92, smallest: 40 }],
    font: "Poppins-Black",
    width: textWidth,
  });
  drawLabel(context, {
    content: value,
    x: center,
    y: valueCenter,
    size: amount.size,
    font: "Poppins-Black",
    color: IMAGE_COLORS.value,
  });
  drawLabel(context, {
    content: caption,
    x: center,
    y: captionCenter,
    size: 36,
    font: "Poppins-Medium",
    color: IMAGE_COLORS.caption,
  });
};

const drawBadges = (context: SKRSContext2D, { revealed, score }: HigherLowerPicture) => {
  const center = LAYOUT.width / 2;
  const middle = LAYOUT.photoHeight / 2;
  context.fillStyle = IMAGE_COLORS.badge;
  context.beginPath();
  context.arc(center, middle, LAYOUT.versusRadius, 0, Math.PI * 2);
  context.fill();
  drawLabel(context, { content: "VS", x: center, y: middle, size: 48, font: "Poppins-Bold" });

  const content = `${revealed ? "Final score" : "Score"}: ${score}`;
  context.font = "42px Poppins-SemiBold";
  const width = context.measureText(content).width + 56;
  context.fillStyle = IMAGE_COLORS.badge;
  context.beginPath();
  context.roundRect(center - width / 2, LAYOUT.scoreTop, width, 68, 34);
  context.fill();
  drawLabel(context, { content, x: center, y: LAYOUT.scoreTop + 34, size: 42, font: "Poppins-SemiBold" });
};

export const drawRound = (
  photos: { readonly previous: Image; readonly current: Image },
  picture: HigherLowerPicture,
): Canvas => {
  const canvas = createCanvas(LAYOUT.width, LAYOUT.height);
  const context = canvas.getContext("2d");
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = IMAGE_COLORS.background;
  context.fillRect(0, 0, LAYOUT.width, LAYOUT.height);

  drawSide(context, 0, {
    photo: photos.previous,
    name: picture.previous.keyword,
    value: numberFormat.format(picture.previous.value),
    caption: "monthly searches",
  });
  drawSide(context, LAYOUT.columnWidth + LAYOUT.gap, {
    photo: photos.current,
    name: picture.current.keyword,
    value: picture.revealed ? numberFormat.format(picture.current.value) : "?",
    caption: picture.revealed ? "monthly searches" : "higher or lower?",
  });
  drawBadges(context, picture);
  return canvas;
};
