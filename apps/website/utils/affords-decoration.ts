import { MIN_DEVICE_MEMORY_GB } from "@/constants/dither";
import type { DeviceHints } from "@/types/network";

export const affordsDecoration = ({ connection, deviceMemory }: DeviceHints): boolean =>
  !connection?.saveData &&
  (connection?.effectiveType ?? "4g") === "4g" &&
  (deviceMemory ?? MIN_DEVICE_MEMORY_GB) >= MIN_DEVICE_MEMORY_GB;
