export interface FeaturedServer {
  readonly id: string;
  readonly name: string;
  readonly features: ReadonlyArray<string>;
  readonly memberCount: number;
  readonly iconUrl: string | undefined;
  readonly vanityUrlCode: string | null;
}
