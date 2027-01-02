import { cn } from "@/lib/utils";

interface BillingToggleProps {
  isMonthly: boolean;
  onChange: (isMonthly: boolean) => void;
}

const OPTIONS = [
  { label: "Monthly", monthly: true },
  { label: "Yearly", monthly: false },
];

export const BillingToggle = ({ isMonthly, onChange }: BillingToggleProps) => (
  <fieldset className="flex w-fit rounded-xl border bg-muted p-1" data-ai-ignore>
    {OPTIONS.map(({ label, monthly }) => (
      <label
        key={label}
        className={cn(
          "cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium transition-colors select-none has-focus-visible:outline-2",
          isMonthly === monthly ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <input
          type="radio"
          name="billing"
          className="sr-only"
          checked={isMonthly === monthly}
          onChange={() => onChange(monthly)}
        />
        {label}
      </label>
    ))}
  </fieldset>
);
