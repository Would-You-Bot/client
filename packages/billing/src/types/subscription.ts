export interface ActiveSubscription {
  readonly id: string;
  readonly expiresAt: Date;
  readonly userId: string | null;
}
