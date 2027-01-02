import {
  type APICheckboxComponent,
  type APICheckboxGroupComponent,
  type APIColorPickerComponent,
  type APITextInputComponent,
  ComponentType,
  TextInputStyle,
} from "discord-api-types/v10";

interface TextField {
  readonly placeholder?: string;
  readonly required?: boolean;
  readonly paragraph?: boolean;
  readonly maxLength?: number;
  readonly value?: string | null;
}

export const textInput = (
  customId: string,
  { maxLength, paragraph = false, placeholder, required = true, value }: TextField = {},
): APITextInputComponent => ({
  type: ComponentType.TextInput,
  custom_id: customId,
  style: paragraph ? TextInputStyle.Paragraph : TextInputStyle.Short,
  required,
  ...(placeholder === undefined ? {} : { placeholder: placeholder.slice(0, 100) }),
  ...(maxLength === undefined ? {} : { max_length: maxLength }),
  ...(value == null || value === "" ? {} : { value }),
});

export const checkbox = (customId: string, checked: boolean): APICheckboxComponent => ({
  type: ComponentType.Checkbox,
  custom_id: customId,
  default: checked,
});

export const checkboxGroup = (
  customId: string,
  options: APICheckboxGroupComponent["options"],
  required: boolean,
): APICheckboxGroupComponent => ({
  type: ComponentType.CheckboxGroup,
  custom_id: customId,
  options,
  required,
  min_values: required ? 1 : 0,
  max_values: options.length,
});

export const colorPicker = (customId: string, color: number): APIColorPickerComponent => ({
  type: ComponentType.ColorPicker,
  custom_id: customId,
  required: true,
  default: color,
});
