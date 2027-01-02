interface Size {
  readonly width: number;
  readonly height: number;
}

export const coverCrop = (source: Size, target: Size, focusY: number) => {
  const scale = Math.max(target.width / source.width, target.height / source.height);
  const width = target.width / scale;
  const height = target.height / scale;
  return { x: (source.width - width) / 2, y: (source.height - height) * focusY, width, height };
};
