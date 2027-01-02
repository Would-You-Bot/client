export type AppStore = "appStore" | "googlePlay" | "gameJolt";

export interface AppDownload {
  readonly store: AppStore;
  readonly href: string;
}

export interface AppScreenshots {
  readonly height: number;
  readonly light: string;
  readonly captions: ReadonlyArray<string>;
}

export interface MobileApp {
  readonly slug: string;
  readonly name: string;
  readonly tagline: string;
  readonly description: ReadonlyArray<string>;
  readonly features: ReadonlyArray<string>;
  readonly note: string;
  readonly operatingSystem: string;
  readonly downloads: ReadonlyArray<AppDownload>;
  readonly screenshots: AppScreenshots;
}
