"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type PillOption = {
  value: string;
  /** The full name in the list. */
  label: string;
  /** Shown before the name in the list. */
  mark?: string;
  /** Shown after the name in the list. */
  detail?: string;
};

type PillListboxProps = {
  options: readonly PillOption[];
  value: string;
  onChange: (value: string) => void;
  /** What the closed pill shows for the chosen option. */
  trigger: ReactNode;
  /** Names the control for screen readers, such as "Country to research". */
  label: string;
  searchPlaceholder?: string;
  className?: string;
};

const PILL =
  "inline-flex min-h-12 items-center gap-2 rounded-full border border-ink/30 bg-paper px-4 text-base text-ink transition-colors hover:border-ink focus-visible:border-ink";

/**
 * A pill that opens a short searchable list. It follows the combobox pattern: arrow keys move through the
 * list while typing stays in the search box, Enter picks, Escape or a click outside closes.
 */
export function PillListbox({ options, value, onChange, trigger, label, searchPlaceholder = "Search", className }: PillListboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  const shown = useMemo(() => {
    const wanted = search.trim().toLowerCase();
    return wanted ? options.filter(({ label: name, detail }) => `${name} ${detail ?? ""}`.toLowerCase().includes(wanted)) : options;
  }, [options, search]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, [open]);

  function show() {
    setSearch("");
    setActive(Math.max(0, options.findIndex((option) => option.value === value)));
    setOpen(true);
  }

  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }

  function pick(option: PillOption) {
    onChange(option.value);
    close(true);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (shown.length === 0 ? 0 : (index + (event.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (shown[active]) pick(shown[active]);
    } else if (event.key === "Tab") {
      close(false);
    }
  }

  const activeId = shown[active] ? `${id}-${shown[active].value}` : undefined;

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        className={cn(PILL, "w-full justify-between")}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={(event) => {
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            show();
          }
        }}
      >
        <span className="flex min-w-0 items-center gap-2">{trigger}</span>
        <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="tone-light absolute top-full left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line p-2 shadow-lift">
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              autoFocus
              type="text"
              role="combobox"
              aria-label={searchPlaceholder}
              aria-expanded
              aria-controls={`${id}-list`}
              aria-activedescendant={activeId}
              aria-autocomplete="list"
              autoComplete="off"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="min-h-11 w-full rounded-full border border-ink/30 bg-paper pr-4 pl-9 text-base text-ink placeholder:text-muted focus-visible:border-ink"
            />
          </div>
          <ul id={`${id}-list`} role="listbox" aria-label={label} className="mt-2 max-h-64 overflow-y-auto overscroll-contain">
            {shown.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-${option.value}`}
                role="option"
                aria-selected={option.value === value}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => pick(option)}
                onPointerMove={() => setActive(index)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-base",
                  index === active && "bg-shelf",
                  option.value === value && "font-semibold",
                )}
              >
                {option.mark && (
                  <span aria-hidden className="w-6 shrink-0 text-center text-lg">
                    {option.mark}
                  </span>
                )}
                <span className="min-w-0 flex-1 break-words">{option.label}</span>
                {option.detail && <span className="shrink-0 text-sm text-muted">{option.detail}</span>}
                {option.value === value && <Check aria-hidden className="size-4 shrink-0" />}
              </li>
            ))}
            {shown.length === 0 && <li className="px-3 py-3 text-muted">Nothing matches &ldquo;{search.trim()}&rdquo;.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
