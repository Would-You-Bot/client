export const webhookName = (name: string): string =>
  name
    .replace(/discord|everyone|clyde/gi, "")
    .trim()
    .slice(0, 80) || "Would You";
