import type { HigherLowerItem } from "@would-you/domain";
import catalog from "../../data/higher-lower.json" with { type: "json" };

export const higherLowerItems: ReadonlyArray<HigherLowerItem> = catalog.data;

const byId = new Map(higherLowerItems.map((item) => [item.id, item]));

export const playableHigherLowerItems = higherLowerItems.filter(({ incompleteImage }) => !incompleteImage);

export const findHigherLowerItem = (id: string): HigherLowerItem | undefined => byId.get(id);
