import {
  type AutocompleteInteraction,
  CheckboxBuilder,
  CheckboxGroupBuilder,
  CheckboxGroupOptionBuilder,
  ColorPickerBuilder,
  type Interaction,
  LabelBuilder,
  ModalBuilder,
  type ModalSubmitInteraction,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { reportError } from "./errorHandler";

export type ModalCompatibleInteraction = Exclude<
  Interaction,
  AutocompleteInteraction | ModalSubmitInteraction
>;

export type ArrayOfOneToFiveItems<T> = T[];

export type ModalFieldType = "text" | "checkbox" | "checkboxGroup" | "color";

export interface ModalFieldOption {
  label: string;
  value: string;
  description?: string;
  default?: boolean;
}

export interface ModalFieldData {
  customId: string;
  type?: ModalFieldType;
  style?: "line" | "paragraph";
  label: string;
  description?: string;
  minLen?: number;
  maxLen?: number;
  required?: boolean;
  prefill?: string;
  placeholder?: string;
  default?: boolean;
  options?: ModalFieldOption[];
  minValues?: number;
  maxValues?: number;
  defaultColor?: number;
}

export interface ModalData {
  customId: string;
  title: string;
  fields: ArrayOfOneToFiveItems<ModalFieldData>;
}

export interface ModalFieldValues {
  fieldValues: { customId: string; value: string }[];
  values: Record<string, string | boolean | number | readonly string[] | null>;
}

export class Modal {
  constructor(public data: ModalData) {}

  public static isValidModalData(
    data: ModalData,
  ): { valid: true; data: ModalData } | { valid: false; reason: string } {
    const inRange = (n: number, min: number, max: number) =>
      n >= min && n <= max;
    const idRegex = /^[a-zA-Z0-9_-]{1,100}$/;

    if (data.fields.length < 1 || data.fields.length > 5) {
      return { valid: false, reason: "A modal must have between 1 and 5 fields" };
    }

    const idsToCheck = [data.customId, ...data.fields.map((f) => f.customId)];
    if (idsToCheck.some((id) => !idRegex.test(id))) {
      return {
        valid: false,
        reason: `At least 1 customId doesn't match ${idRegex}`,
      };
    }

    if (!inRange(data.title.length, 1, 45)) {
      return {
        valid: false,
        reason: "Modal title length is out of range (1, 45)",
      };
    }

    for (const field of data.fields) {
      if (!inRange(field.label.length, 1, 45)) {
        return {
          valid: false,
          reason: "At least 1 field label length is out of range (1, 45)",
        };
      }

      if (
        field.description !== undefined &&
        !inRange(field.description.length, 1, 100)
      ) {
        return {
          valid: false,
          reason: "At least 1 field description length is out of range (1, 100)",
        };
      }

      const type = field.type ?? "text";

      if (type === "checkboxGroup") {
        const options = field.options ?? [];
        if (options.length < 1 || options.length > 10) {
          return {
            valid: false,
            reason: "Checkbox groups must have between 1 and 10 options",
          };
        }
        for (const option of options) {
          if (!inRange(option.label.length, 1, 100)) {
            return {
              valid: false,
              reason: "At least 1 option label length is out of range (1, 100)",
            };
          }
          if (!inRange(option.value.length, 1, 100)) {
            return {
              valid: false,
              reason: "At least 1 option value length is out of range (1, 100)",
            };
          }
          if (
            option.description !== undefined &&
            !inRange(option.description.length, 1, 100)
          ) {
            return {
              valid: false,
              reason:
                "At least 1 option description length is out of range (1, 100)",
            };
          }
        }
        if (
          field.minValues !== undefined &&
          !inRange(field.minValues, 0, 10)
        ) {
          return {
            valid: false,
            reason: "minValues is out of range (0, 10)",
          };
        }
        if (
          field.maxValues !== undefined &&
          !inRange(field.maxValues, 1, 10)
        ) {
          return {
            valid: false,
            reason: "maxValues is out of range (1, 10)",
          };
        }
        if (
          field.minValues !== undefined &&
          field.maxValues !== undefined &&
          field.minValues > field.maxValues
        ) {
          return {
            valid: false,
            reason: "minValues must be less than or equal to maxValues",
          };
        }
      }

      if (type === "color" && field.defaultColor !== undefined) {
        if (!inRange(field.defaultColor, 0, 0xffffff)) {
          return {
            valid: false,
            reason: "defaultColor is out of range (0, 16777215)",
          };
        }
      }

      if (type === "text") {
        if (
          field.minLen !== undefined &&
          !inRange(field.minLen, 0, 4000)
        ) {
          return {
            valid: false,
            reason: "At least 1 field's minLen property is out of range (0, 4000)",
          };
        }
        if (
          field.maxLen !== undefined &&
          !inRange(field.maxLen, 1, 4000)
        ) {
          return {
            valid: false,
            reason: "At least 1 field's maxLen property is out of range (1, 4000)",
          };
        }
        if (
          field.placeholder !== undefined &&
          !inRange(field.placeholder.length, 1, 100)
        ) {
          return {
            valid: false,
            reason: "At least 1 field's placeholder length is out of range (1, 100)",
          };
        }
        if (
          field.prefill !== undefined &&
          !inRange(field.prefill.length, 1, 4000)
        ) {
          return {
            valid: false,
            reason: "At least 1 field's prefill length is out of range (1, 4000)",
          };
        }
      }
    }

    return { valid: true, data };
  }

  private buildLabel(field: ModalFieldData) {
    const label = new LabelBuilder().setLabel(field.label);
    if (field.description) label.setDescription(field.description);

    const type = field.type ?? "text";
    if (type === "checkbox") {
      label.setCheckboxComponent(
        new CheckboxBuilder()
          .setCustomId(field.customId)
          .setDefault(Boolean(field.default)),
      );
    } else if (type === "checkboxGroup") {
      const group = new CheckboxGroupBuilder()
        .setCustomId(field.customId)
        .setOptions(
          ...(field.options ?? []).map((option) => {
            const builder = new CheckboxGroupOptionBuilder()
              .setLabel(option.label)
              .setValue(option.value)
              .setDefault(Boolean(option.default));
            if (option.description) builder.setDescription(option.description);
            return builder;
          }),
        );
      if (field.minValues !== undefined) group.setMinValues(field.minValues);
      if (field.maxValues !== undefined) group.setMaxValues(field.maxValues);
      if (field.required !== undefined) group.setRequired(field.required);
      label.setCheckboxGroupComponent(group);
    } else if (type === "color") {
      const picker = new ColorPickerBuilder().setCustomId(field.customId);
      if (field.required !== undefined) picker.setRequired(field.required);
      if (field.defaultColor !== undefined) {
        picker.setDefaultColor(field.defaultColor);
      }
      label.setColorPickerComponent(picker);
    } else {
      const textInput = new TextInputBuilder()
        .setCustomId(field.customId)
        .setStyle(
          field.style === "paragraph"
            ? TextInputStyle.Paragraph
            : TextInputStyle.Short,
        )
        .setRequired(field.required);
      if (field.minLen !== undefined) textInput.setMinLength(field.minLen);
      if (field.maxLen !== undefined) textInput.setMaxLength(field.maxLen);
      if (field.placeholder !== undefined) {
        textInput.setPlaceholder(field.placeholder);
      }
      if (field.prefill !== undefined) textInput.setValue(field.prefill);
      label.setTextInputComponent(textInput);
    }

    return label;
  }

  private async show(
    interaction: ModalCompatibleInteraction,
  ): Promise<{ success: true } | { success: false; reason: string }> {
    if (interaction.deferred) {
      return {
        success: false,
        reason: "Modals cannot be shown to deferred interactions",
      };
    }

    const validationResult = Modal.isValidModalData(this.data);
    if (!validationResult.valid) {
      return { success: false, reason: validationResult.reason };
    }

    const modalBuilder = new ModalBuilder()
      .setCustomId(this.data.customId)
      .setTitle(this.data.title)
      .addLabelComponents(...this.data.fields.map((field) => this.buildLabel(field)));

    const result = await interaction
      .showModal(modalBuilder)
      .catch((err: Error) => `Unhandled error occured: ${err}`);

    return typeof result === "string"
      ? { success: false, reason: result }
      : { success: true };
  }

  public async getData(
    interaction: ModalCompatibleInteraction,
    time = 60_000,
  ): Promise<
    | { success: true; data: { modal: ModalSubmitInteraction } & ModalFieldValues }
    | { success: false; err: string; data?: undefined }
  > {
    const showResult = await this.show(interaction);
    if (!showResult.success) {
      await reportError(
        undefined,
        interaction,
        new Error(showResult.reason),
        { context: "modal show" },
      );
      return { success: false, err: showResult.reason };
    }

    const submitResult = await interaction
      .awaitModalSubmit({
        time,
        filter: (modalInteraction: ModalSubmitInteraction) =>
          modalInteraction.customId === this.data.customId &&
          modalInteraction.user.id === interaction.user.id &&
          modalInteraction.guildId === interaction.guildId &&
          modalInteraction.channelId === interaction.channelId,
      })
      .catch(() => null);

    if (!submitResult) {
      return { success: false, err: "Modal submission timed out." };
    }

    const values: ModalFieldValues["values"] = {};
    const fieldValues: { customId: string; value: string }[] = [];

    for (const field of this.data.fields) {
      const type = field.type ?? "text";
      if (type === "checkbox") {
        values[field.customId] = submitResult.fields.getCheckbox(
          field.customId,
        );
      } else if (type === "checkboxGroup") {
        values[field.customId] = submitResult.fields.getCheckboxGroup(
          field.customId,
        );
      } else if (type === "color") {
        values[field.customId] =
          submitResult.fields.getPickedColor(
            field.customId,
            Boolean(field.required),
          ) ?? null;
      } else {
        const value = submitResult.fields.getTextInputValue(field.customId);
        values[field.customId] = value;
        fieldValues.push({ customId: field.customId, value });
      }
    }

    return {
      success: true,
      data: {
        modal: submitResult,
        fieldValues,
        values,
      },
    };
  }
}
