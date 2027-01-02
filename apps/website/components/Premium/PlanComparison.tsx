import { Check, X } from "lucide-react";
import { PLAN_COMPARISON } from "@/constants/premium";
import { cn } from "@/lib/utils";

interface PlanValueProps {
  value: string | boolean;
  className?: string;
}

const PlanValue = ({ className, value }: PlanValueProps) => {
  if (typeof value === "string") return value;
  const Icon = value ? Check : X;
  return (
    <>
      <Icon aria-hidden className={cn("mx-auto size-5", value ? className : "text-muted-foreground/60")} />
      <span className="sr-only">{value ? "Yes" : "No"}</span>
    </>
  );
};

export const PlanComparison = () => (
  <section className="mx-auto w-full max-w-4xl">
    <h2 className="text-center text-3xl sm:text-4xl">Plan Comparison</h2>
    <p className="mt-3 text-center text-muted-foreground">
      Compare the features of our free and premium plans
    </p>
    <div className="mt-8 overflow-hidden rounded-2xl border">
      <table className="w-full table-fixed text-sm sm:text-base">
        <thead className="bg-muted">
          <tr>
            <td className="w-2/5 sm:w-1/2" />
            <th scope="col" className="px-3 py-4 font-medium">
              Free
            </th>
            <th scope="col" className="px-3 py-4 font-medium">
              Premium
            </th>
          </tr>
        </thead>
        <tbody>
          {PLAN_COMPARISON.map(({ criteria, free, premium }) => (
            <tr key={criteria} className="border-t">
              <th scope="row" className="px-4 py-4 text-left font-normal sm:px-6">
                {criteria}
              </th>
              <td className="px-3 py-4 text-center text-muted-foreground">
                <PlanValue value={free} />
              </td>
              <td className="px-3 py-4 text-center font-medium">
                <PlanValue value={premium} className="text-link" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);
