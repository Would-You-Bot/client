export interface WebhookTarget {
  readonly id: string;
  readonly token: string;
}

export const parseWebhookUrl = (url: string): WebhookTarget | null => {
  const match = /\/webhooks\/(\d+)\/([\w-]+)/.exec(url);
  return match?.[1] === undefined || match[2] === undefined ? null : { id: match[1], token: match[2] };
};
