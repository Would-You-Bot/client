const SIGNATURES: ReadonlyArray<readonly [type: string, start: string]> = [
  ["image/png", "89504e47"],
  ["image/jpeg", "ffd8ff"],
  ["image/gif", "47494638"],
  ["image/webp", "52494646"],
];

export const imageDataUri = (image: Uint8Array): string | null => {
  const bytes = Buffer.from(image);
  const start = bytes.subarray(0, 4).toString("hex");
  const type = SIGNATURES.find(([, signature]) => start.startsWith(signature))?.[0];
  return type === undefined ? null : `data:${type};base64,${bytes.toString("base64")}`;
};
