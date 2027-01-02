export interface FooterLink {
  readonly name: string;
  readonly href: string;
  readonly newTab?: boolean;
}

export interface FooterColumn {
  readonly title: string;
  readonly links: ReadonlyArray<FooterLink>;
}
