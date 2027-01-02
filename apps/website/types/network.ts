export interface DeviceHints {
  readonly connection?: {
    readonly saveData?: boolean;
    readonly effectiveType?: string;
  };
  readonly deviceMemory?: number;
}
