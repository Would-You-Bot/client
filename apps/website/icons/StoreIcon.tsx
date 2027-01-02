import type { SVGProps } from "react";
import { STORE_ICON_PATHS } from "@/constants/store-icons";
import type { AppStore } from "@/types/app";

interface StoreIconProps extends SVGProps<SVGSVGElement> {
  store: AppStore;
}

export const StoreIcon = ({ store, ...props }: StoreIconProps) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
    <path d={STORE_ICON_PATHS[store]} />
  </svg>
);
