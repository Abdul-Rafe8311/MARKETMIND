import { cn } from "@/lib/utils";

/** How a pill tab looks, whether it's a button or a link. */
export function tabClass(active: boolean): string {
  return cn(
    "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors sm:text-base",
    active ? "bg-brand text-on-brand" : "text-ink hover:bg-ink/8",
  );
}

type TabsProps<Value extends string> = {
  label: string;
  options: { value: Value; label: string }[];
  selected: Value;
  onSelect: (value: Value) => void;
};

/** Pills that switch what's shown. */
export function Tabs<Value extends string>({ label, options, selected, onSelect }: TabsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full flex-wrap gap-1 rounded-3xl bg-shelf p-1 sm:rounded-full">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === selected}
          onClick={() => onSelect(option.value)}
          className={tabClass(option.value === selected)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
