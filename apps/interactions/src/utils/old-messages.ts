import {
  type APIComponentInContainer,
  type APIMessage,
  type APIMessageTopLevelComponent,
  ComponentType,
  MessageFlags,
} from "discord-api-types/v10";
import type { MessageBody } from "../types/message.ts";
import { notice, type Row } from "./components.ts";
import { isV2 } from "./interactions.ts";

type MapRow = (row: Row) => Row | null;

const isForVoting = (component: Row["components"][number]): boolean =>
  "custom_id" in component && /^(voting|votingMember|result)_/.test(component.custom_id);

const votingPart = (row: Row): Row | null => {
  const components = row.components.filter(isForVoting);
  return components.length === 0 ? null : { ...row, components };
};

const mapRows = (
  components: ReadonlyArray<APIMessageTopLevelComponent>,
  map: MapRow,
): APIMessageTopLevelComponent[] =>
  components.flatMap((component): APIMessageTopLevelComponent[] => {
    if (component.type === ComponentType.ActionRow) {
      const mapped = map(component);
      return mapped === null ? [] : [mapped];
    }
    if (component.type !== ComponentType.Container) return [component];
    const children = component.components.flatMap((child): APIComponentInContainer[] => {
      if (child.type !== ComponentType.ActionRow) return [child];
      const mapped = map(child);
      return mapped === null ? [] : [mapped];
    });
    return children.length === 0 ? [] : [{ ...component, components: children }];
  });

const withComponents = (message: APIMessage, components: APIMessageTopLevelComponent[]): MessageBody => {
  if (!isV2(message)) return { components };
  return components.length === 0
    ? { ...notice("This message is no longer active.", "neutral"), flags: MessageFlags.IsComponentsV2 }
    : { components, flags: MessageFlags.IsComponentsV2 };
};

export const keepVotingButtons = (message: APIMessage): MessageBody =>
  withComponents(message, mapRows(message.components ?? [], votingPart));

export const enableResults = (message: APIMessage): MessageBody | null => {
  let changed = false;
  const components = mapRows(message.components ?? [], (row) => ({
    ...row,
    components: row.components.map((component) => {
      if (
        component.type !== ComponentType.Button ||
        !("custom_id" in component) ||
        !component.custom_id.startsWith("result_") ||
        !component.disabled
      ) {
        return component;
      }
      changed = true;
      return { ...component, disabled: false };
    }),
  }));
  return changed ? withComponents(message, components) : null;
};
